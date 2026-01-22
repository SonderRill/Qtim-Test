import { MigrationInterface, QueryRunner } from 'typeorm'

export class Init1769019577045 implements MigrationInterface {
  name = 'Init1769019577045'

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Создаём расширение pg_trgm для триграмного индекса
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`)

    await queryRunner.query(
      `CREATE TABLE "articles" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "description" text NOT NULL, "publishedAt" TIMESTAMP NOT NULL DEFAULT now(), "authorId" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_0a6e2c450d83e0b6052c2793334" PRIMARY KEY ("id"))`,
    )
    await queryRunner.query(
      `CREATE INDEX "IDX_articles_createdAt" ON "articles" ("createdAt") `,
    )
    await queryRunner.query(
      `CREATE INDEX "IDX_articles_publishedAt" ON "articles" ("publishedAt") `,
    )
    await queryRunner.query(
      `CREATE INDEX "IDX_articles_authorId" ON "articles" ("authorId") `,
    )
    // Создаём GIN триграмный индекс для быстрого поиска по вхождениям в title
    await queryRunner.query(
      `CREATE INDEX "IDX_articles_title_gin" ON "articles" USING GIN (title gin_trgm_ops)`,
    )
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "email" character varying NOT NULL, "password" character varying NOT NULL, "username" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    )
    await queryRunner.query(
      `ALTER TABLE "articles" ADD CONSTRAINT "FK_65d9ccc1b02f4d904e90bd76a34" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "articles" DROP CONSTRAINT "FK_65d9ccc1b02f4d904e90bd76a34"`,
    )
    await queryRunner.query(`DROP TABLE "users"`)
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_articles_title_gin"`,
    )
    await queryRunner.query(`DROP INDEX "public"."IDX_articles_authorId"`)
    await queryRunner.query(`DROP INDEX "public"."IDX_articles_publishedAt"`)
    await queryRunner.query(`DROP INDEX "public"."IDX_articles_createdAt"`)
    await queryRunner.query(`DROP TABLE "articles"`)
  }
}
