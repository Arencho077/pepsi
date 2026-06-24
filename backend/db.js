// ── База данных: подключение, создание таблиц, начальные данные ──────────────
import pg from "pg";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error("\n❌ Не задан DATABASE_URL.");
  console.error("   Скопируй backend/.env.example в backend/.env и впиши строку подключения к PostgreSQL.");
  console.error("   Как получить её бесплатно — в ИНСТРУКЦИЯ.md.\n");
}

const isLocal = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || "");

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

export async function initDb() {
  // Таблицы создаются автоматически при первом запуске.
  await pool.query(`
    create extension if not exists pgcrypto;

    create table if not exists requests (
      id           uuid primary key default gen_random_uuid(),
      request_id   text unique,
      created_at   timestamptz default now(),
      agent        text not null,
      smartcode    text not null,
      change_type  text not null,
      bd_date      date,
      other_type   text,
      order_value  text,
      products     jsonb default '[]'::jsonb,
      reason       text,
      status       text default 'new',
      comments     jsonb default '[]'::jsonb,
      timeline     jsonb default '[]'::jsonb,
      last_updated text
    );

    create sequence if not exists req_seq;

    create table if not exists agents (
      code   text primary key,
      name   text,
      region text,
      phone  text,
      status text default 'active'
    );

    create table if not exists admins (
      id            uuid primary key default gen_random_uuid(),
      email         text unique,
      name          text,
      role          text default 'owner',
      password_hash text
    );

    create table if not exists notifications (
      id         uuid primary key default gen_random_uuid(),
      created_at timestamptz default now(),
      text       text,
      read       boolean default false
    );
  `);

  // Демо-агенты (один раз).
  const a = await pool.query("select count(*)::int as n from agents");
  if (a.rows[0].n === 0) {
    await pool.query(`
      insert into agents (code, name, region, phone, status) values
      ('X1','Aram Sargsyan','Yerevan','+37491111111','active'),
      ('X2','Lusine Karapetyan','Gyumri','+37493222222','active'),
      ('X3','Vardan Hovhannisyan','Vanadzor','+37494333333','inactive');
    `);
  }

  // Владелец для входа в дашборд (один раз).
  const ad = await pool.query("select count(*)::int as n from admins");
  if (ad.rows[0].n === 0) {
    const email = process.env.OWNER_EMAIL || "owner@pepsi.am";
    const pw = process.env.OWNER_PASSWORD || "pepsi123";
    const hash = await bcrypt.hash(pw, 10);
    await pool.query(
      "insert into admins (email, name, role, password_hash) values ($1,$2,'owner',$3)",
      [email, "Armen Petrosyan", hash]
    );
    console.log(`\n👤 Вход в дашборд:  ${email}  /  ${pw}`);
    console.log("   (поменять можно в backend/.env → OWNER_PASSWORD, затем удалить строку в таблице admins)\n");
  }
}
