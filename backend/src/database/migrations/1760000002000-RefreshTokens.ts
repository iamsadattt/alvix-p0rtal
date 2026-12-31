import { MigrationInterface, QueryRunner } from 'typeorm';

export class RefreshTokens1760000002000 implements MigrationInterface {
  name = 'RefreshTokens1760000002000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE refresh_tokens (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      subject_id UUID NOT NULL,
      role VARCHAR(30) NOT NULL CHECK (role IN ('SUPER_ADMIN','ADMIN','APPLICANT')),
      token_hash VARCHAR(64) NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL,
      revoked_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await q.query(`CREATE INDEX idx_refresh_tokens_subject ON refresh_tokens(subject_id, role)`);
    await q.query(`CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at)`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS refresh_tokens`);
  }
}
