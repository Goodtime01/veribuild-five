import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  boolean,
  integer,
  bigint,
  doublePrecision,
  jsonb,
  numeric,
  uuid,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', [
  'diaspora_owner',
  'contractor',
  'supplier',
  'qs_inspector',
  'ngo_admin',
]);

export const projectTierEnum = pgEnum('project_tier', [
  'basic_2_5',
  'pro_4_0',
  'vip_6_0',
  'co_building_estate',
]);

export const milestoneStageEnum = pgEnum('milestone_stage', [
  'foundation',
  'blockwork',
  'roofing',
  'plastering',
  'finishing',
]);

export const milestoneStatusEnum = pgEnum('milestone_status', [
  'locked',
  'funded',
  'proof_submitted',
  'qs_verified',
  'released',
  'disputed',
  'refunded',
]);

// Better Auth Tables
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  role: userRoleEnum('role').notNull().default('diaspora_owner'),
  phone: text('phone'),
  countryCode: text('country_code').default('GB'),
  subscriptionTier: text('subscription_tier').default('free'),
  paystackRecipientCode: text('paystack_recipient_code'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
});

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Contractor Reputation
export const contractorScores = pgTable('contractor_scores', {
  contractorId: text('contractor_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  cacVerified: boolean('cac_verified').notNull().default(false),
  completedMilestones: integer('completed_milestones').notNull().default(0),
  onTimeMilestones: integer('on_time_milestones').notNull().default(0),
  avgQsQuality: numeric('avg_qs_quality', { precision: 3, scale: 2 }).notNull().default('5.00'),
  priceHonestyScore: numeric('price_honesty_score', { precision: 3, scale: 2 }).notNull().default('5.00'),
  isSuspended: boolean('is_suspended').notNull().default(false),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// White-Label NGO / Church Orgs ($199/mo)
export const organizations = pgTable('organizations', {
  id: uuid('id').defaultRandom().primaryKey(),
  ownerId: text('owner_id')
    .notNull()
    .references(() => user.id),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  titheAutoPercentBps: integer('tithe_auto_percent_bps').notNull().default(1000),
  isActive: boolean('is_active').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Projects
export const projects = pgTable('projects', {
  id: uuid('id').defaultRandom().primaryKey(),
  ownerId: text('owner_id')
    .notNull()
    .references(() => user.id),
  contractorId: text('contractor_id').references(() => user.id),
  qsInspectorId: text('qs_inspector_id').references(() => user.id),
  organizationId: uuid('organization_id').references(() => organizations.id),
  title: text('title').notNull(),
  city: text('city').notNull(),
  address: text('address').notNull(),
  siteLat: doublePrecision('site_lat').notNull(),
  siteLng: doublePrecision('site_lng').notNull(),
  geofenceRadiusMeters: integer('geofence_radius_meters').notNull().default(75),
  tier: projectTierEnum('tier').notNull().default('basic_2_5'),
  currency: text('currency').notNull().default('NGN'),
  totalBudgetMinor: bigint('total_budget_minor', { mode: 'number' }).notNull(),
  escrowHeldMinor: bigint('escrow_held_minor', { mode: 'number' }).notNull().default(0),
  isCoBuildingEstate: boolean('is_co_building_estate').notNull().default(false),
  noWorkNoPayInsured: boolean('no_work_no_pay_insured').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Milestones
export const milestones = pgTable('milestones', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  stage: milestoneStageEnum('stage').notNull(),
  sequenceOrder: integer('sequence_order').notNull(),
  title: text('title').notNull(),
  amountMinor: bigint('amount_minor', { mode: 'number' }).notNull(),
  fundedMinor: bigint('funded_minor', { mode: 'number' }).notNull().default(0),
  deadlineAt: timestamp('deadline_at').notNull(),
  penaltyPerHourBps: integer('penalty_per_hour_bps').notNull().default(25),
  maxPenaltyBps: integer('max_penalty_bps').notNull().default(2500),
  penaltyDeductedMinor: bigint('penalty_deducted_minor', { mode: 'number' }).notNull().default(0),
  netPayoutMinor: bigint('net_payout_minor', { mode: 'number' }).notNull().default(0),
  status: milestoneStatusEnum('status').notNull().default('locked'),
  releasedAt: timestamp('released_at'),
});

// GPS-Stamped Video Proofs
export const milestoneProofs = pgTable('milestone_proofs', {
  id: uuid('id').defaultRandom().primaryKey(),
  milestoneId: uuid('milestone_id')
    .notNull()
    .references(() => milestones.id, { onDelete: 'cascade' }),
  uploadedBy: text('uploaded_by')
    .notNull()
    .references(() => user.id),
  videoR2Key: text('video_r2_key').notNull(),
  sha256Hash: text('sha256_hash').notNull(),
  capturedLat: doublePrecision('captured_lat').notNull(),
  capturedLng: doublePrecision('captured_lng').notNull(),
  distanceFromSiteMeters: doublePrecision('distance_from_site_meters').notNull(),
  isWithinGeofence: boolean('is_within_geofence').notNull(),
  deviceCapturedAt: timestamp('device_captured_at').notNull(),
  serverReceivedAt: timestamp('server_received_at').notNull().defaultNow(),
  qsApproved: boolean('qs_approved').notNull().default(false),
  ownerApproved: boolean('owner_approved').notNull().default(false),
});

// Escrow & Heaven & Angels Ledger
export const escrowLedger = pgTable('escrow_ledger', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').references(() => projects.id),
  milestoneId: uuid('milestone_id').references(() => milestones.id),
  entryType: text('entry_type').notNull(),
  amountMinor: bigint('amount_minor', { mode: 'number' }).notNull(),
  currency: text('currency').notNull().default('NGN'),
  externalRef: text('external_ref'),
  metadata: jsonb('metadata').notNull().default({}),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Live Material Price Tracker
export const materialPrices = pgTable('material_prices', {
  id: uuid('id').defaultRandom().primaryKey(),
  city: text('city').notNull(),
  materialName: text('material_name').notNull(),
  unit: text('unit').notNull(),
  priceMinor: bigint('price_minor', { mode: 'number' }).notNull(),
  currency: text('currency').notNull().default('NGN'),
  recordedAt: timestamp('recorded_at').notNull().defaultNow(),
});

// Land Verifications ($99 / $199)
export const landVerifications = pgTable('land_verifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  requesterId: text('requester_id')
    .notNull()
    .references(() => user.id),
  city: text('city').notNull(),
  packageUsd: integer('package_usd').notNull(),
  surveyPlanStatus: text('survey_plan_status').default('pending'),
  cOfOStatus: text('c_of_o_status').default('pending'),
  omonileClearance: text('omonile_clearance').default('pending'),
  droneVideoR2Key: text('drone_video_r2_key'),
  status: text('status').notNull().default('awaiting_payment'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Solar Live Site Cameras ($15/mo)
export const siteCameras = pgTable('site_cameras', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  deviceSerial: text('device_serial').notNull().unique(),
  hlsStreamUrl: text('hls_stream_url').notNull(),
  solarBatteryPercent: integer('solar_battery_percent').default(100),
  isSubscriptionActive: boolean('is_subscription_active').notNull().default(false),
});