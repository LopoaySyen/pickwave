import { foreignKey, integer, primaryKey, sqliteTable, text, unique } from "drizzle-orm/sqlite-core"

export const users = sqliteTable("users", {
  id: text().primaryKey(),
  name: text().notNull(),
  login: text().notNull().unique(),
  salt: text().notNull(),
  verifier: text().notNull(),
})

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" })

export const sessions = sqliteTable("sessions", {
  id: text().primaryKey(),
  user: userId(),
  expires: integer().notNull(),
})

export const groups = sqliteTable("clubs", {
  id: text().primaryKey(),
  name: text().notNull(),
  code: text().notNull().unique(),
  memberLimit: integer("member_limit"),
  joinOpen: integer("join_open").notNull().default(1),
  owner: text()
    .notNull()
    .references(() => users.id),
  created: integer().notNull(),
})

const groupId = () =>
  text("club_id")
    .notNull()
    .references(() => groups.id, { onDelete: "cascade" })

export const members = sqliteTable(
  "members",
  {
    group: groupId(),
    user: userId(),
    joined: integer().notNull(),
    admin: integer("is_admin").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.group, t.user] })],
)

export const programs = sqliteTable(
  "programs",
  {
    id: text().primaryKey(),
    title: text().notNull(),
    normalized: text().notNull(),
    kind: text().notNull(),
    year: integer().notNull(),
    cover: text(),
    platform: text().notNull().default(""),
    creator: text().notNull().default(""),
    duration: integer().notNull().default(0),
  },
  (t) => [unique().on(t.normalized, t.kind, t.year)],
)

const programId = () =>
  text("program_id")
    .notNull()
    .references(() => programs.id, { onDelete: "cascade" })

export const recommendations = sqliteTable(
  "recommendations",
  {
    user: userId(),
    program: programId(),
    note: text().notNull(),
    publishNote: integer("publish_note").notNull().default(0),
    url: text().notNull(),
    publicUrl: text("public_url").notNull().default(""),
    // Keep existing recommendations limited to the groups their authors selected.
    scope: text("share_scope", { enum: ["all", "selected"] })
      .notNull()
      .default("selected"),
    created: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.user, t.program] })],
)

// Only explicit selections require rows. All-group recommendations follow membership directly.
export const shares = sqliteTable(
  "shares",
  {
    user: text("user_id").notNull(),
    program: text("program_id").notNull(),
    group: text("club_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.group, t.program, t.user] }),
    foreignKey({
      columns: [t.user, t.program],
      foreignColumns: [recommendations.user, recommendations.program],
    }).onDelete("cascade"),
    foreignKey({ columns: [t.group, t.user], foreignColumns: [members.group, members.user] }).onDelete(
      "cascade",
    ),
  ],
)

export const library = sqliteTable(
  "library",
  {
    user: userId(),
    program: programId(),
    saved: integer().notNull().default(0),
    watched: integer().notNull().default(0),
    changed: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.user, t.program] })],
)
