import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { DataSource, IsNull, Repository } from 'typeorm';
import { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { User } from '../users/entities/user.entity';
import { Applicant } from '../applicants/entities/applicant.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { AdminLoginDto, ApplicantLoginDto, ChangePasswordDto } from './dto/auth.dto';

const ACCESS_TOKEN_TTL_SEC = 60 * 60; // 1 hour (matches JwtModule signOptions)
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function hashToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Applicant) private applicants: Repository<Applicant>,
    @InjectRepository(RefreshToken) private refreshTokens: Repository<RefreshToken>,
    private dataSource: DataSource,
    private jwt: JwtService,
  ) {}

  // A real hash verified against when the account doesn't exist, so timing doesn't reveal valid logins.
  private dummyHash = argon2.hash('timing-equalizer');

  private async check(hash: string | undefined, password: string) {
    try { return (await argon2.verify(hash ?? (await this.dummyHash), password)) && !!hash; } catch { return false; }
  }

  private async verifyAdminCredentials(dto: AdminLoginDto): Promise<AuthUser> {
    const user = await this.users.createQueryBuilder('u').addSelect('u.passwordHash')
      .where('u.email = :email', { email: dto.email.toLowerCase() }).getOne();
    const ok = await this.check(user?.passwordHash, dto.password);
    if (!ok || !user!.isActive) throw new UnauthorizedException('Invalid credentials');
    return { sub: user!.id, role: user!.role as Role };
  }

  private async verifyApplicantCredentials(dto: ApplicantLoginDto): Promise<AuthUser> {
    const a = await this.applicants.createQueryBuilder('a').addSelect('a.passwordHash')
      .where('a.passportNumber = :p', { p: dto.passportNumber.trim().toUpperCase() }).getOne();
    const ok = await this.check(a?.passwordHash, dto.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    return { sub: a!.id, role: Role.APPLICANT };
  }

  private async issueTokenPair(user: AuthUser) {
    const accessToken = await this.jwt.signAsync({ sub: user.sub, role: user.role });
    const refreshToken = randomBytes(48).toString('base64url');
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
    await this.refreshTokens.save(
      this.refreshTokens.create({
        subjectId: user.sub,
        role: user.role,
        tokenHash: hashToken(refreshToken),
        expiresAt,
      }),
    );
    return { accessToken, refreshToken, expiresIn: ACCESS_TOKEN_TTL_SEC, user };
  }

  async adminLogin(dto: AdminLoginDto) {
    const user = await this.verifyAdminCredentials(dto);
    return this.jwt.signAsync({ sub: user.sub, role: user.role });
  }

  async applicantLogin(dto: ApplicantLoginDto) {
    const user = await this.verifyApplicantCredentials(dto);
    return this.jwt.signAsync({ sub: user.sub, role: user.role });
  }

  async mobileAdminLogin(dto: AdminLoginDto) {
    return this.issueTokenPair(await this.verifyAdminCredentials(dto));
  }

  async mobileApplicantLogin(dto: ApplicantLoginDto) {
    return this.issueTokenPair(await this.verifyApplicantCredentials(dto));
  }

  /** Atomically revokes the presented refresh token and rotates a fresh token pair. */
  async mobileRefresh(rawToken: string) {
    const tokenHash = hashToken(rawToken);
    const raw = await this.dataSource.query(
      `UPDATE refresh_tokens
          SET revoked_at = now()
        WHERE token_hash = $1
          AND revoked_at IS NULL
          AND expires_at > now()
        RETURNING subject_id AS "subjectId", role`,
      [tokenHash],
    );
    // TypeORM's postgres driver returns [rows, affectedCount] for UPDATE ... RETURNING.
    const rows = Array.isArray(raw?.[0]) ? raw[0] : raw;
    const hit = rows?.[0] as { subjectId: string; role: Role } | undefined;
    if (!hit) throw new UnauthorizedException('Invalid or expired refresh token');

    const { subjectId, role } = hit;
    if (role === Role.APPLICANT) {
      if (!(await this.applicants.existsBy({ id: subjectId }))) {
        throw new UnauthorizedException('Account no longer active');
      }
    } else {
      const admin = await this.users.findOneBy({ id: subjectId });
      if (!admin || !admin.isActive) throw new UnauthorizedException('Account no longer active');
    }

    return this.issueTokenPair({ sub: subjectId, role });
  }

  async mobileLogout(rawToken: string) {
    await this.refreshTokens.update(
      { tokenHash: hashToken(rawToken), revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
    return { ok: true };
  }

  /** Any logged-in user (admin, super admin or applicant) changes their own password; the old one is required. */
  async changePassword(user: AuthUser, dto: ChangePasswordDto) {
    const isApplicant = user.role === Role.APPLICANT;
    const repo: Repository<any> = isApplicant ? this.applicants : this.users;
    const row = await repo.createQueryBuilder('x').addSelect('x.passwordHash').where('x.id = :id', { id: user.sub }).getOne();
    if (!row || !(await this.check(row.passwordHash, dto.currentPassword))) throw new BadRequestException('Current password is incorrect');
    const min = isApplicant ? 8 : 10;
    if (dto.newPassword.length < min) throw new BadRequestException(`New password must be at least ${min} characters`);
    if (dto.newPassword === dto.currentPassword) throw new BadRequestException('New password must be different from the current one');
    await repo.update(user.sub, { passwordHash: await argon2.hash(dto.newPassword) });
    // Revoke active mobile refresh tokens so old devices must re-authenticate.
    await this.refreshTokens.update(
      { subjectId: user.sub, role: user.role, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
    return { ok: true };
  }
}
