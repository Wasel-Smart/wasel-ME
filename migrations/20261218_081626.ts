import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."_locales" AS ENUM('en');
  CREATE TYPE "public"."enum_wallet_transactions_kind" AS ENUM('topup', 'ride', 'bus', 'package', 'refund', 'bonus');
  CREATE TYPE "public"."enum__wallet_transactions_v_version_kind" AS ENUM('topup', 'ride', 'bus', 'package', 'refund', 'bonus');
  CREATE TYPE "public"."enum_ride_bookings_status" AS ENUM('booked', 'cancelled');
  CREATE TYPE "public"."enum__ride_bookings_v_version_status" AS ENUM('booked', 'cancelled');
  CREATE TYPE "public"."enum_packages_status" AS ENUM('listed', 'accepted', 'in_transit', 'delivered', 'cancelled');
  CREATE TYPE "public"."enum__packages_v_version_status" AS ENUM('listed', 'accepted', 'in_transit', 'delivered', 'cancelled');
  CREATE TYPE "public"."enum_package_bookings_status" AS ENUM('accepted', 'cancelled');
  CREATE TYPE "public"."enum__package_bookings_v_version_status" AS ENUM('accepted', 'cancelled');
  CREATE TYPE "public"."enum_notifications_kind" AS ENUM('ride', 'package', 'bus', 'wallet', 'system');
  CREATE TYPE "public"."enum__notifications_v_version_kind" AS ENUM('ride', 'package', 'bus', 'wallet', 'system');
  CREATE TYPE "public"."enum_payload_llm_instructions_entity_type" AS ENUM('collection', 'global');
  CREATE TABLE "admins_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "admins" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "admins_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"_h_folders_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"_stored" boolean,
  	"_transforms" jsonb,
  	"original_filename" varchar,
  	"original_url" varchar,
  	"original_mime_type" varchar,
  	"original_filesize" numeric,
  	"original_width" numeric,
  	"original_height" numeric,
  	"original_prefix" varchar,
  	"original__objectkey" varchar,
  	"original__stored" boolean,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "media_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"tags_id" integer,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_media_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_alt" varchar NOT NULL,
  	"version__h_folders_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_url" varchar,
  	"version_thumbnail_u_r_l" varchar,
  	"version_filename" varchar,
  	"version_mime_type" varchar,
  	"version_filesize" numeric,
  	"version_width" numeric,
  	"version_height" numeric,
  	"version__stored" boolean,
  	"version__transforms" jsonb,
  	"version_original_filename" varchar,
  	"version_original_url" varchar,
  	"version_original_mime_type" varchar,
  	"version_original_filesize" numeric,
  	"version_original_width" numeric,
  	"version_original_height" numeric,
  	"version_original_prefix" varchar,
  	"version_original__objectkey" varchar,
  	"version_original__stored" boolean,
  	"version_focal_x" numeric,
  	"version_focal_y" numeric,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_media_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"tags_id" integer,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "folders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_h_folders_id" integer,
  	"name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "folders_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_folders_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__h_folders_id" integer,
  	"version_name" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_folders_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_h_tags_id" integer,
  	"name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tags_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_tags_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__h_tags_id" integer,
  	"version_name" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_tags_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"balance_j_o_d" numeric DEFAULT 0,
  	"driver_online" boolean DEFAULT false,
  	"full_name" varchar,
  	"phone" varchar,
  	"home_city" varchar,
  	"avatar_emoji" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "users_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_users_v_version_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "_users_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_balance_j_o_d" numeric DEFAULT 0,
  	"version_driver_online" boolean DEFAULT false,
  	"version_full_name" varchar,
  	"version_phone" varchar,
  	"version_home_city" varchar,
  	"version_avatar_emoji" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_email" varchar NOT NULL,
  	"version_reset_password_token" varchar,
  	"version_reset_password_expiration" timestamp(3) with time zone,
  	"version_salt" varchar,
  	"version_hash" varchar,
  	"version_reset_password_requested_at" timestamp(3) with time zone,
  	"version_login_attempts" numeric DEFAULT 0,
  	"version_lock_until" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_users_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "bus_departures" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"service_code" varchar NOT NULL,
  	"origin" varchar NOT NULL,
  	"origin_ar" varchar NOT NULL,
  	"destination" varchar NOT NULL,
  	"destination_ar" varchar NOT NULL,
  	"departure_at" timestamp(3) with time zone NOT NULL,
  	"capacity" numeric NOT NULL,
  	"fare" numeric NOT NULL,
  	"demo" boolean DEFAULT true,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "bus_departures_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_bus_departures_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_service_code" varchar NOT NULL,
  	"version_origin" varchar NOT NULL,
  	"version_origin_ar" varchar NOT NULL,
  	"version_destination" varchar NOT NULL,
  	"version_destination_ar" varchar NOT NULL,
  	"version_departure_at" timestamp(3) with time zone NOT NULL,
  	"version_capacity" numeric NOT NULL,
  	"version_fare" numeric NOT NULL,
  	"version_demo" boolean DEFAULT true,
  	"version_active" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_bus_departures_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "bus_bookings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"departure_id" integer NOT NULL,
  	"seat" numeric NOT NULL,
  	"rider_id" integer,
  	"seat_key" varchar,
  	"rider_key" varchar,
  	"ticket" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "bus_bookings_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_bus_bookings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_departure_id" integer NOT NULL,
  	"version_seat" numeric NOT NULL,
  	"version_rider_id" integer,
  	"version_seat_key" varchar,
  	"version_rider_key" varchar,
  	"version_ticket" jsonb,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_bus_bookings_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "wallet_transactions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer,
  	"label" varchar NOT NULL,
  	"amount" numeric NOT NULL,
  	"kind" "enum_wallet_transactions_kind" NOT NULL,
  	"icon" varchar,
  	"ref" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "wallet_transactions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_wallet_transactions_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_owner_id" integer,
  	"version_label" varchar NOT NULL,
  	"version_amount" numeric NOT NULL,
  	"version_kind" "enum__wallet_transactions_v_version_kind" NOT NULL,
  	"version_icon" varchar,
  	"version_ref" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_wallet_transactions_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "ride_trips" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"origin" varchar NOT NULL,
  	"destination" varchar NOT NULL,
  	"departure_at" timestamp(3) with time zone NOT NULL,
  	"seats" numeric NOT NULL,
  	"fare" numeric NOT NULL,
  	"vehicle" varchar NOT NULL,
  	"notes" varchar,
  	"active" boolean DEFAULT true,
  	"poster_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "ride_trips_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_ride_trips_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_origin" varchar NOT NULL,
  	"version_destination" varchar NOT NULL,
  	"version_departure_at" timestamp(3) with time zone NOT NULL,
  	"version_seats" numeric NOT NULL,
  	"version_fare" numeric NOT NULL,
  	"version_vehicle" varchar NOT NULL,
  	"version_notes" varchar,
  	"version_active" boolean DEFAULT true,
  	"version_poster_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_ride_trips_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "ride_bookings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"trip_id" integer NOT NULL,
  	"rider_id" integer,
  	"rider_trip_key" varchar,
  	"status" "enum_ride_bookings_status" DEFAULT 'booked' NOT NULL,
  	"snapshot" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "ride_bookings_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_ride_bookings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_trip_id" integer NOT NULL,
  	"version_rider_id" integer,
  	"version_rider_trip_key" varchar,
  	"version_status" "enum__ride_bookings_v_version_status" DEFAULT 'booked' NOT NULL,
  	"version_snapshot" jsonb,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_ride_bookings_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "packages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"from_city" varchar NOT NULL,
  	"to_city" varchar NOT NULL,
  	"weight_kg" numeric NOT NULL,
  	"recipient_name" varchar NOT NULL,
  	"recipient_phone" varchar NOT NULL,
  	"contents" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"status" "enum_packages_status" DEFAULT 'listed' NOT NULL,
  	"sender_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "packages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_packages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_from_city" varchar NOT NULL,
  	"version_to_city" varchar NOT NULL,
  	"version_weight_kg" numeric NOT NULL,
  	"version_recipient_name" varchar NOT NULL,
  	"version_recipient_phone" varchar NOT NULL,
  	"version_contents" varchar NOT NULL,
  	"version_active" boolean DEFAULT true,
  	"version_status" "enum__packages_v_version_status" DEFAULT 'listed' NOT NULL,
  	"version_sender_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_packages_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "package_bookings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"package_id" integer NOT NULL,
  	"courier_id" integer,
  	"sender_id" integer,
  	"booking_key" varchar,
  	"status" "enum_package_bookings_status" DEFAULT 'accepted' NOT NULL,
  	"snapshot" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "package_bookings_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_package_bookings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_package_id" integer NOT NULL,
  	"version_courier_id" integer,
  	"version_sender_id" integer,
  	"version_booking_key" varchar,
  	"version_status" "enum__package_bookings_v_version_status" DEFAULT 'accepted' NOT NULL,
  	"version_snapshot" jsonb,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_package_bookings_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "notifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer,
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"title_ar" varchar,
  	"body_ar" varchar,
  	"icon" varchar,
  	"kind" "enum_notifications_kind" NOT NULL,
  	"read" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "notifications_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_notifications_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_owner_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_body" varchar NOT NULL,
  	"version_title_ar" varchar,
  	"version_body_ar" varchar,
  	"version_icon" varchar,
  	"version_kind" "enum__notifications_v_version_kind" NOT NULL,
  	"version_read" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_notifications_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"media_id" integer,
  	"folders_id" integer,
  	"tags_id" integer,
  	"users_id" integer,
  	"bus_departures_id" integer,
  	"bus_bookings_id" integer,
  	"wallet_transactions_id" integer,
  	"ride_trips_id" integer,
  	"ride_bookings_id" integer,
  	"packages_id" integer,
  	"package_bookings_id" integer,
  	"notifications_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions" (
  	"id" varchar PRIMARY KEY NOT NULL,
  	"entity_slug" varchar NOT NULL,
  	"entity_type" "enum_payload_llm_instructions_entity_type" NOT NULL,
  	"additional_instructions" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" varchar NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"users_id" integer
  );
  
  ALTER TABLE "admins_sessions" ADD CONSTRAINT "admins_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media" ADD CONSTRAINT "media__h_folders_id_folders_id_fk" FOREIGN KEY ("_h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "media_rels" ADD CONSTRAINT "media_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_rels" ADD CONSTRAINT "media_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_rels" ADD CONSTRAINT "media_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_rels" ADD CONSTRAINT "media_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_media_v" ADD CONSTRAINT "_media_v_parent_id_media_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_media_v" ADD CONSTRAINT "_media_v_version__h_folders_id_folders_id_fk" FOREIGN KEY ("version__h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_media_v_rels" ADD CONSTRAINT "_media_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_media_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_media_v_rels" ADD CONSTRAINT "_media_v_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_media_v_rels" ADD CONSTRAINT "_media_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_media_v_rels" ADD CONSTRAINT "_media_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "folders" ADD CONSTRAINT "folders__h_folders_id_folders_id_fk" FOREIGN KEY ("_h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "folders_rels" ADD CONSTRAINT "folders_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."folders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "folders_rels" ADD CONSTRAINT "folders_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "folders_rels" ADD CONSTRAINT "folders_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_folders_v" ADD CONSTRAINT "_folders_v_parent_id_folders_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_folders_v" ADD CONSTRAINT "_folders_v_version__h_folders_id_folders_id_fk" FOREIGN KEY ("version__h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_folders_v_rels" ADD CONSTRAINT "_folders_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_folders_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_folders_v_rels" ADD CONSTRAINT "_folders_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_folders_v_rels" ADD CONSTRAINT "_folders_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tags" ADD CONSTRAINT "tags__h_tags_id_tags_id_fk" FOREIGN KEY ("_h_tags_id") REFERENCES "public"."tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tags_rels" ADD CONSTRAINT "tags_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tags_rels" ADD CONSTRAINT "tags_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tags_rels" ADD CONSTRAINT "tags_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tags_v" ADD CONSTRAINT "_tags_v_parent_id_tags_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tags_v" ADD CONSTRAINT "_tags_v_version__h_tags_id_tags_id_fk" FOREIGN KEY ("version__h_tags_id") REFERENCES "public"."tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tags_v_rels" ADD CONSTRAINT "_tags_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_tags_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tags_v_rels" ADD CONSTRAINT "_tags_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tags_v_rels" ADD CONSTRAINT "_tags_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v_version_sessions" ADD CONSTRAINT "_users_v_version_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_users_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v" ADD CONSTRAINT "_users_v_parent_id_users_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_users_v_rels" ADD CONSTRAINT "_users_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_users_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v_rels" ADD CONSTRAINT "_users_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v_rels" ADD CONSTRAINT "_users_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bus_departures_rels" ADD CONSTRAINT "bus_departures_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."bus_departures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bus_departures_rels" ADD CONSTRAINT "bus_departures_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bus_departures_rels" ADD CONSTRAINT "bus_departures_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bus_departures_v" ADD CONSTRAINT "_bus_departures_v_parent_id_bus_departures_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."bus_departures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_bus_departures_v_rels" ADD CONSTRAINT "_bus_departures_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_bus_departures_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bus_departures_v_rels" ADD CONSTRAINT "_bus_departures_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bus_departures_v_rels" ADD CONSTRAINT "_bus_departures_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bus_bookings" ADD CONSTRAINT "bus_bookings_departure_id_bus_departures_id_fk" FOREIGN KEY ("departure_id") REFERENCES "public"."bus_departures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "bus_bookings" ADD CONSTRAINT "bus_bookings_rider_id_users_id_fk" FOREIGN KEY ("rider_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "bus_bookings_rels" ADD CONSTRAINT "bus_bookings_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."bus_bookings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bus_bookings_rels" ADD CONSTRAINT "bus_bookings_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bus_bookings_rels" ADD CONSTRAINT "bus_bookings_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bus_bookings_v" ADD CONSTRAINT "_bus_bookings_v_parent_id_bus_bookings_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."bus_bookings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_bus_bookings_v" ADD CONSTRAINT "_bus_bookings_v_version_departure_id_bus_departures_id_fk" FOREIGN KEY ("version_departure_id") REFERENCES "public"."bus_departures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_bus_bookings_v" ADD CONSTRAINT "_bus_bookings_v_version_rider_id_users_id_fk" FOREIGN KEY ("version_rider_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_bus_bookings_v_rels" ADD CONSTRAINT "_bus_bookings_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_bus_bookings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bus_bookings_v_rels" ADD CONSTRAINT "_bus_bookings_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bus_bookings_v_rels" ADD CONSTRAINT "_bus_bookings_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wallet_transactions_rels" ADD CONSTRAINT "wallet_transactions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."wallet_transactions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "wallet_transactions_rels" ADD CONSTRAINT "wallet_transactions_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "wallet_transactions_rels" ADD CONSTRAINT "wallet_transactions_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_wallet_transactions_v" ADD CONSTRAINT "_wallet_transactions_v_parent_id_wallet_transactions_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."wallet_transactions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_wallet_transactions_v" ADD CONSTRAINT "_wallet_transactions_v_version_owner_id_users_id_fk" FOREIGN KEY ("version_owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_wallet_transactions_v_rels" ADD CONSTRAINT "_wallet_transactions_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_wallet_transactions_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_wallet_transactions_v_rels" ADD CONSTRAINT "_wallet_transactions_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_wallet_transactions_v_rels" ADD CONSTRAINT "_wallet_transactions_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ride_trips" ADD CONSTRAINT "ride_trips_poster_id_users_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ride_trips_rels" ADD CONSTRAINT "ride_trips_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."ride_trips"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ride_trips_rels" ADD CONSTRAINT "ride_trips_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ride_trips_rels" ADD CONSTRAINT "ride_trips_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ride_trips_v" ADD CONSTRAINT "_ride_trips_v_parent_id_ride_trips_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."ride_trips"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ride_trips_v" ADD CONSTRAINT "_ride_trips_v_version_poster_id_users_id_fk" FOREIGN KEY ("version_poster_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ride_trips_v_rels" ADD CONSTRAINT "_ride_trips_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_ride_trips_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ride_trips_v_rels" ADD CONSTRAINT "_ride_trips_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ride_trips_v_rels" ADD CONSTRAINT "_ride_trips_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ride_bookings" ADD CONSTRAINT "ride_bookings_trip_id_ride_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."ride_trips"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ride_bookings" ADD CONSTRAINT "ride_bookings_rider_id_users_id_fk" FOREIGN KEY ("rider_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ride_bookings_rels" ADD CONSTRAINT "ride_bookings_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."ride_bookings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ride_bookings_rels" ADD CONSTRAINT "ride_bookings_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ride_bookings_rels" ADD CONSTRAINT "ride_bookings_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ride_bookings_v" ADD CONSTRAINT "_ride_bookings_v_parent_id_ride_bookings_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."ride_bookings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ride_bookings_v" ADD CONSTRAINT "_ride_bookings_v_version_trip_id_ride_trips_id_fk" FOREIGN KEY ("version_trip_id") REFERENCES "public"."ride_trips"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ride_bookings_v" ADD CONSTRAINT "_ride_bookings_v_version_rider_id_users_id_fk" FOREIGN KEY ("version_rider_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ride_bookings_v_rels" ADD CONSTRAINT "_ride_bookings_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_ride_bookings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ride_bookings_v_rels" ADD CONSTRAINT "_ride_bookings_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ride_bookings_v_rels" ADD CONSTRAINT "_ride_bookings_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "packages" ADD CONSTRAINT "packages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "packages_rels" ADD CONSTRAINT "packages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "packages_rels" ADD CONSTRAINT "packages_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "packages_rels" ADD CONSTRAINT "packages_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_packages_v" ADD CONSTRAINT "_packages_v_parent_id_packages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."packages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_packages_v" ADD CONSTRAINT "_packages_v_version_sender_id_users_id_fk" FOREIGN KEY ("version_sender_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_packages_v_rels" ADD CONSTRAINT "_packages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_packages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_packages_v_rels" ADD CONSTRAINT "_packages_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_packages_v_rels" ADD CONSTRAINT "_packages_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "package_bookings" ADD CONSTRAINT "package_bookings_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "package_bookings" ADD CONSTRAINT "package_bookings_courier_id_users_id_fk" FOREIGN KEY ("courier_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "package_bookings" ADD CONSTRAINT "package_bookings_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "package_bookings_rels" ADD CONSTRAINT "package_bookings_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."package_bookings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "package_bookings_rels" ADD CONSTRAINT "package_bookings_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "package_bookings_rels" ADD CONSTRAINT "package_bookings_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_package_bookings_v" ADD CONSTRAINT "_package_bookings_v_parent_id_package_bookings_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."package_bookings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_package_bookings_v" ADD CONSTRAINT "_package_bookings_v_version_package_id_packages_id_fk" FOREIGN KEY ("version_package_id") REFERENCES "public"."packages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_package_bookings_v" ADD CONSTRAINT "_package_bookings_v_version_courier_id_users_id_fk" FOREIGN KEY ("version_courier_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_package_bookings_v" ADD CONSTRAINT "_package_bookings_v_version_sender_id_users_id_fk" FOREIGN KEY ("version_sender_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_package_bookings_v_rels" ADD CONSTRAINT "_package_bookings_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_package_bookings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_package_bookings_v_rels" ADD CONSTRAINT "_package_bookings_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_package_bookings_v_rels" ADD CONSTRAINT "_package_bookings_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "notifications" ADD CONSTRAINT "notifications_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notifications_rels" ADD CONSTRAINT "notifications_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "notifications_rels" ADD CONSTRAINT "notifications_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "notifications_rels" ADD CONSTRAINT "notifications_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_notifications_v" ADD CONSTRAINT "_notifications_v_parent_id_notifications_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."notifications"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_notifications_v" ADD CONSTRAINT "_notifications_v_version_owner_id_users_id_fk" FOREIGN KEY ("version_owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_notifications_v_rels" ADD CONSTRAINT "_notifications_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_notifications_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_notifications_v_rels" ADD CONSTRAINT "_notifications_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_notifications_v_rels" ADD CONSTRAINT "_notifications_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_folders_fk" FOREIGN KEY ("folders_id") REFERENCES "public"."folders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_bus_departures_fk" FOREIGN KEY ("bus_departures_id") REFERENCES "public"."bus_departures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_bus_bookings_fk" FOREIGN KEY ("bus_bookings_id") REFERENCES "public"."bus_bookings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_wallet_transactions_fk" FOREIGN KEY ("wallet_transactions_id") REFERENCES "public"."wallet_transactions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ride_trips_fk" FOREIGN KEY ("ride_trips_id") REFERENCES "public"."ride_trips"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ride_bookings_fk" FOREIGN KEY ("ride_bookings_id") REFERENCES "public"."ride_bookings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_packages_fk" FOREIGN KEY ("packages_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_package_bookings_fk" FOREIGN KEY ("package_bookings_id") REFERENCES "public"."package_bookings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notifications_fk" FOREIGN KEY ("notifications_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_llm_instructions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "admins_sessions_order_idx" ON "admins_sessions" USING btree ("_order");
  CREATE INDEX "admins_sessions_parent_id_idx" ON "admins_sessions" USING btree ("_parent_id");
  CREATE INDEX "admins_updated_at_idx" ON "admins" USING btree ("updated_at");
  CREATE INDEX "admins_created_at_idx" ON "admins" USING btree ("created_at");
  CREATE UNIQUE INDEX "admins_email_idx" ON "admins" USING btree ("email");
  CREATE INDEX "admins_rels_order_idx" ON "admins_rels" USING btree ("order");
  CREATE INDEX "admins_rels_parent_idx" ON "admins_rels" USING btree ("parent_id");
  CREATE INDEX "admins_rels_path_idx" ON "admins_rels" USING btree ("path");
  CREATE INDEX "admins_rels_admins_id_idx" ON "admins_rels" USING btree ("admins_id");
  CREATE INDEX "admins_rels_users_id_idx" ON "admins_rels" USING btree ("users_id");
  CREATE INDEX "media__h_folders_idx" ON "media" USING btree ("_h_folders_id");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_original_original_filename_idx" ON "media" USING btree ("original_filename");
  CREATE INDEX "media_rels_order_idx" ON "media_rels" USING btree ("order");
  CREATE INDEX "media_rels_parent_idx" ON "media_rels" USING btree ("parent_id");
  CREATE INDEX "media_rels_path_idx" ON "media_rels" USING btree ("path");
  CREATE INDEX "media_rels_tags_id_idx" ON "media_rels" USING btree ("tags_id");
  CREATE INDEX "media_rels_admins_id_idx" ON "media_rels" USING btree ("admins_id");
  CREATE INDEX "media_rels_users_id_idx" ON "media_rels" USING btree ("users_id");
  CREATE INDEX "_media_v_parent_idx" ON "_media_v" USING btree ("parent_id");
  CREATE INDEX "_media_v_version_version__h_folders_idx" ON "_media_v" USING btree ("version__h_folders_id");
  CREATE INDEX "_media_v_version_version_updated_at_idx" ON "_media_v" USING btree ("version_updated_at");
  CREATE INDEX "_media_v_version_version_created_at_idx" ON "_media_v" USING btree ("version_created_at");
  CREATE INDEX "_media_v_version_version_filename_idx" ON "_media_v" USING btree ("version_filename");
  CREATE INDEX "_media_v_version_original_version_original_filename_idx" ON "_media_v" USING btree ("version_original_filename");
  CREATE INDEX "_media_v_created_at_idx" ON "_media_v" USING btree ("created_at");
  CREATE INDEX "_media_v_updated_at_idx" ON "_media_v" USING btree ("updated_at");
  CREATE INDEX "_media_v_rels_order_idx" ON "_media_v_rels" USING btree ("order");
  CREATE INDEX "_media_v_rels_parent_idx" ON "_media_v_rels" USING btree ("parent_id");
  CREATE INDEX "_media_v_rels_path_idx" ON "_media_v_rels" USING btree ("path");
  CREATE INDEX "_media_v_rels_tags_id_idx" ON "_media_v_rels" USING btree ("tags_id");
  CREATE INDEX "_media_v_rels_admins_id_idx" ON "_media_v_rels" USING btree ("admins_id");
  CREATE INDEX "_media_v_rels_users_id_idx" ON "_media_v_rels" USING btree ("users_id");
  CREATE INDEX "folders__h_folders_idx" ON "folders" USING btree ("_h_folders_id");
  CREATE INDEX "folders_updated_at_idx" ON "folders" USING btree ("updated_at");
  CREATE INDEX "folders_created_at_idx" ON "folders" USING btree ("created_at");
  CREATE INDEX "folders_rels_order_idx" ON "folders_rels" USING btree ("order");
  CREATE INDEX "folders_rels_parent_idx" ON "folders_rels" USING btree ("parent_id");
  CREATE INDEX "folders_rels_path_idx" ON "folders_rels" USING btree ("path");
  CREATE INDEX "folders_rels_admins_id_idx" ON "folders_rels" USING btree ("admins_id");
  CREATE INDEX "folders_rels_users_id_idx" ON "folders_rels" USING btree ("users_id");
  CREATE INDEX "_folders_v_parent_idx" ON "_folders_v" USING btree ("parent_id");
  CREATE INDEX "_folders_v_version_version__h_folders_idx" ON "_folders_v" USING btree ("version__h_folders_id");
  CREATE INDEX "_folders_v_version_version_updated_at_idx" ON "_folders_v" USING btree ("version_updated_at");
  CREATE INDEX "_folders_v_version_version_created_at_idx" ON "_folders_v" USING btree ("version_created_at");
  CREATE INDEX "_folders_v_created_at_idx" ON "_folders_v" USING btree ("created_at");
  CREATE INDEX "_folders_v_updated_at_idx" ON "_folders_v" USING btree ("updated_at");
  CREATE INDEX "_folders_v_rels_order_idx" ON "_folders_v_rels" USING btree ("order");
  CREATE INDEX "_folders_v_rels_parent_idx" ON "_folders_v_rels" USING btree ("parent_id");
  CREATE INDEX "_folders_v_rels_path_idx" ON "_folders_v_rels" USING btree ("path");
  CREATE INDEX "_folders_v_rels_admins_id_idx" ON "_folders_v_rels" USING btree ("admins_id");
  CREATE INDEX "_folders_v_rels_users_id_idx" ON "_folders_v_rels" USING btree ("users_id");
  CREATE INDEX "tags__h_tags_idx" ON "tags" USING btree ("_h_tags_id");
  CREATE INDEX "tags_updated_at_idx" ON "tags" USING btree ("updated_at");
  CREATE INDEX "tags_created_at_idx" ON "tags" USING btree ("created_at");
  CREATE INDEX "tags_rels_order_idx" ON "tags_rels" USING btree ("order");
  CREATE INDEX "tags_rels_parent_idx" ON "tags_rels" USING btree ("parent_id");
  CREATE INDEX "tags_rels_path_idx" ON "tags_rels" USING btree ("path");
  CREATE INDEX "tags_rels_admins_id_idx" ON "tags_rels" USING btree ("admins_id");
  CREATE INDEX "tags_rels_users_id_idx" ON "tags_rels" USING btree ("users_id");
  CREATE INDEX "_tags_v_parent_idx" ON "_tags_v" USING btree ("parent_id");
  CREATE INDEX "_tags_v_version_version__h_tags_idx" ON "_tags_v" USING btree ("version__h_tags_id");
  CREATE INDEX "_tags_v_version_version_updated_at_idx" ON "_tags_v" USING btree ("version_updated_at");
  CREATE INDEX "_tags_v_version_version_created_at_idx" ON "_tags_v" USING btree ("version_created_at");
  CREATE INDEX "_tags_v_created_at_idx" ON "_tags_v" USING btree ("created_at");
  CREATE INDEX "_tags_v_updated_at_idx" ON "_tags_v" USING btree ("updated_at");
  CREATE INDEX "_tags_v_rels_order_idx" ON "_tags_v_rels" USING btree ("order");
  CREATE INDEX "_tags_v_rels_parent_idx" ON "_tags_v_rels" USING btree ("parent_id");
  CREATE INDEX "_tags_v_rels_path_idx" ON "_tags_v_rels" USING btree ("path");
  CREATE INDEX "_tags_v_rels_admins_id_idx" ON "_tags_v_rels" USING btree ("admins_id");
  CREATE INDEX "_tags_v_rels_users_id_idx" ON "_tags_v_rels" USING btree ("users_id");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "users_rels_order_idx" ON "users_rels" USING btree ("order");
  CREATE INDEX "users_rels_parent_idx" ON "users_rels" USING btree ("parent_id");
  CREATE INDEX "users_rels_path_idx" ON "users_rels" USING btree ("path");
  CREATE INDEX "users_rels_admins_id_idx" ON "users_rels" USING btree ("admins_id");
  CREATE INDEX "users_rels_users_id_idx" ON "users_rels" USING btree ("users_id");
  CREATE INDEX "_users_v_version_sessions_order_idx" ON "_users_v_version_sessions" USING btree ("_order");
  CREATE INDEX "_users_v_version_sessions_parent_id_idx" ON "_users_v_version_sessions" USING btree ("_parent_id");
  CREATE INDEX "_users_v_parent_idx" ON "_users_v" USING btree ("parent_id");
  CREATE INDEX "_users_v_version_version_updated_at_idx" ON "_users_v" USING btree ("version_updated_at");
  CREATE INDEX "_users_v_version_version_created_at_idx" ON "_users_v" USING btree ("version_created_at");
  CREATE INDEX "_users_v_version_version_email_idx" ON "_users_v" USING btree ("version_email");
  CREATE INDEX "_users_v_created_at_idx" ON "_users_v" USING btree ("created_at");
  CREATE INDEX "_users_v_updated_at_idx" ON "_users_v" USING btree ("updated_at");
  CREATE INDEX "_users_v_rels_order_idx" ON "_users_v_rels" USING btree ("order");
  CREATE INDEX "_users_v_rels_parent_idx" ON "_users_v_rels" USING btree ("parent_id");
  CREATE INDEX "_users_v_rels_path_idx" ON "_users_v_rels" USING btree ("path");
  CREATE INDEX "_users_v_rels_admins_id_idx" ON "_users_v_rels" USING btree ("admins_id");
  CREATE INDEX "_users_v_rels_users_id_idx" ON "_users_v_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX "bus_departures_service_code_idx" ON "bus_departures" USING btree ("service_code");
  CREATE INDEX "bus_departures_departure_at_idx" ON "bus_departures" USING btree ("departure_at");
  CREATE INDEX "bus_departures_updated_at_idx" ON "bus_departures" USING btree ("updated_at");
  CREATE INDEX "bus_departures_created_at_idx" ON "bus_departures" USING btree ("created_at");
  CREATE INDEX "bus_departures_rels_order_idx" ON "bus_departures_rels" USING btree ("order");
  CREATE INDEX "bus_departures_rels_parent_idx" ON "bus_departures_rels" USING btree ("parent_id");
  CREATE INDEX "bus_departures_rels_path_idx" ON "bus_departures_rels" USING btree ("path");
  CREATE INDEX "bus_departures_rels_admins_id_idx" ON "bus_departures_rels" USING btree ("admins_id");
  CREATE INDEX "bus_departures_rels_users_id_idx" ON "bus_departures_rels" USING btree ("users_id");
  CREATE INDEX "_bus_departures_v_parent_idx" ON "_bus_departures_v" USING btree ("parent_id");
  CREATE INDEX "_bus_departures_v_version_version_service_code_idx" ON "_bus_departures_v" USING btree ("version_service_code");
  CREATE INDEX "_bus_departures_v_version_version_departure_at_idx" ON "_bus_departures_v" USING btree ("version_departure_at");
  CREATE INDEX "_bus_departures_v_version_version_updated_at_idx" ON "_bus_departures_v" USING btree ("version_updated_at");
  CREATE INDEX "_bus_departures_v_version_version_created_at_idx" ON "_bus_departures_v" USING btree ("version_created_at");
  CREATE INDEX "_bus_departures_v_created_at_idx" ON "_bus_departures_v" USING btree ("created_at");
  CREATE INDEX "_bus_departures_v_updated_at_idx" ON "_bus_departures_v" USING btree ("updated_at");
  CREATE INDEX "_bus_departures_v_rels_order_idx" ON "_bus_departures_v_rels" USING btree ("order");
  CREATE INDEX "_bus_departures_v_rels_parent_idx" ON "_bus_departures_v_rels" USING btree ("parent_id");
  CREATE INDEX "_bus_departures_v_rels_path_idx" ON "_bus_departures_v_rels" USING btree ("path");
  CREATE INDEX "_bus_departures_v_rels_admins_id_idx" ON "_bus_departures_v_rels" USING btree ("admins_id");
  CREATE INDEX "_bus_departures_v_rels_users_id_idx" ON "_bus_departures_v_rels" USING btree ("users_id");
  CREATE INDEX "bus_bookings_departure_idx" ON "bus_bookings" USING btree ("departure_id");
  CREATE INDEX "bus_bookings_rider_idx" ON "bus_bookings" USING btree ("rider_id");
  CREATE UNIQUE INDEX "bus_bookings_seat_key_idx" ON "bus_bookings" USING btree ("seat_key");
  CREATE UNIQUE INDEX "bus_bookings_rider_key_idx" ON "bus_bookings" USING btree ("rider_key");
  CREATE INDEX "bus_bookings_updated_at_idx" ON "bus_bookings" USING btree ("updated_at");
  CREATE INDEX "bus_bookings_created_at_idx" ON "bus_bookings" USING btree ("created_at");
  CREATE INDEX "bus_bookings_rels_order_idx" ON "bus_bookings_rels" USING btree ("order");
  CREATE INDEX "bus_bookings_rels_parent_idx" ON "bus_bookings_rels" USING btree ("parent_id");
  CREATE INDEX "bus_bookings_rels_path_idx" ON "bus_bookings_rels" USING btree ("path");
  CREATE INDEX "bus_bookings_rels_admins_id_idx" ON "bus_bookings_rels" USING btree ("admins_id");
  CREATE INDEX "bus_bookings_rels_users_id_idx" ON "bus_bookings_rels" USING btree ("users_id");
  CREATE INDEX "_bus_bookings_v_parent_idx" ON "_bus_bookings_v" USING btree ("parent_id");
  CREATE INDEX "_bus_bookings_v_version_version_departure_idx" ON "_bus_bookings_v" USING btree ("version_departure_id");
  CREATE INDEX "_bus_bookings_v_version_version_rider_idx" ON "_bus_bookings_v" USING btree ("version_rider_id");
  CREATE INDEX "_bus_bookings_v_version_version_seat_key_idx" ON "_bus_bookings_v" USING btree ("version_seat_key");
  CREATE INDEX "_bus_bookings_v_version_version_rider_key_idx" ON "_bus_bookings_v" USING btree ("version_rider_key");
  CREATE INDEX "_bus_bookings_v_version_version_updated_at_idx" ON "_bus_bookings_v" USING btree ("version_updated_at");
  CREATE INDEX "_bus_bookings_v_version_version_created_at_idx" ON "_bus_bookings_v" USING btree ("version_created_at");
  CREATE INDEX "_bus_bookings_v_created_at_idx" ON "_bus_bookings_v" USING btree ("created_at");
  CREATE INDEX "_bus_bookings_v_updated_at_idx" ON "_bus_bookings_v" USING btree ("updated_at");
  CREATE INDEX "_bus_bookings_v_rels_order_idx" ON "_bus_bookings_v_rels" USING btree ("order");
  CREATE INDEX "_bus_bookings_v_rels_parent_idx" ON "_bus_bookings_v_rels" USING btree ("parent_id");
  CREATE INDEX "_bus_bookings_v_rels_path_idx" ON "_bus_bookings_v_rels" USING btree ("path");
  CREATE INDEX "_bus_bookings_v_rels_admins_id_idx" ON "_bus_bookings_v_rels" USING btree ("admins_id");
  CREATE INDEX "_bus_bookings_v_rels_users_id_idx" ON "_bus_bookings_v_rels" USING btree ("users_id");
  CREATE INDEX "wallet_transactions_owner_idx" ON "wallet_transactions" USING btree ("owner_id");
  CREATE INDEX "wallet_transactions_updated_at_idx" ON "wallet_transactions" USING btree ("updated_at");
  CREATE INDEX "wallet_transactions_created_at_idx" ON "wallet_transactions" USING btree ("created_at");
  CREATE INDEX "wallet_transactions_rels_order_idx" ON "wallet_transactions_rels" USING btree ("order");
  CREATE INDEX "wallet_transactions_rels_parent_idx" ON "wallet_transactions_rels" USING btree ("parent_id");
  CREATE INDEX "wallet_transactions_rels_path_idx" ON "wallet_transactions_rels" USING btree ("path");
  CREATE INDEX "wallet_transactions_rels_admins_id_idx" ON "wallet_transactions_rels" USING btree ("admins_id");
  CREATE INDEX "wallet_transactions_rels_users_id_idx" ON "wallet_transactions_rels" USING btree ("users_id");
  CREATE INDEX "_wallet_transactions_v_parent_idx" ON "_wallet_transactions_v" USING btree ("parent_id");
  CREATE INDEX "_wallet_transactions_v_version_version_owner_idx" ON "_wallet_transactions_v" USING btree ("version_owner_id");
  CREATE INDEX "_wallet_transactions_v_version_version_updated_at_idx" ON "_wallet_transactions_v" USING btree ("version_updated_at");
  CREATE INDEX "_wallet_transactions_v_version_version_created_at_idx" ON "_wallet_transactions_v" USING btree ("version_created_at");
  CREATE INDEX "_wallet_transactions_v_created_at_idx" ON "_wallet_transactions_v" USING btree ("created_at");
  CREATE INDEX "_wallet_transactions_v_updated_at_idx" ON "_wallet_transactions_v" USING btree ("updated_at");
  CREATE INDEX "_wallet_transactions_v_rels_order_idx" ON "_wallet_transactions_v_rels" USING btree ("order");
  CREATE INDEX "_wallet_transactions_v_rels_parent_idx" ON "_wallet_transactions_v_rels" USING btree ("parent_id");
  CREATE INDEX "_wallet_transactions_v_rels_path_idx" ON "_wallet_transactions_v_rels" USING btree ("path");
  CREATE INDEX "_wallet_transactions_v_rels_admins_id_idx" ON "_wallet_transactions_v_rels" USING btree ("admins_id");
  CREATE INDEX "_wallet_transactions_v_rels_users_id_idx" ON "_wallet_transactions_v_rels" USING btree ("users_id");
  CREATE INDEX "ride_trips_departure_at_idx" ON "ride_trips" USING btree ("departure_at");
  CREATE INDEX "ride_trips_poster_idx" ON "ride_trips" USING btree ("poster_id");
  CREATE INDEX "ride_trips_updated_at_idx" ON "ride_trips" USING btree ("updated_at");
  CREATE INDEX "ride_trips_created_at_idx" ON "ride_trips" USING btree ("created_at");
  CREATE INDEX "ride_trips_rels_order_idx" ON "ride_trips_rels" USING btree ("order");
  CREATE INDEX "ride_trips_rels_parent_idx" ON "ride_trips_rels" USING btree ("parent_id");
  CREATE INDEX "ride_trips_rels_path_idx" ON "ride_trips_rels" USING btree ("path");
  CREATE INDEX "ride_trips_rels_admins_id_idx" ON "ride_trips_rels" USING btree ("admins_id");
  CREATE INDEX "ride_trips_rels_users_id_idx" ON "ride_trips_rels" USING btree ("users_id");
  CREATE INDEX "_ride_trips_v_parent_idx" ON "_ride_trips_v" USING btree ("parent_id");
  CREATE INDEX "_ride_trips_v_version_version_departure_at_idx" ON "_ride_trips_v" USING btree ("version_departure_at");
  CREATE INDEX "_ride_trips_v_version_version_poster_idx" ON "_ride_trips_v" USING btree ("version_poster_id");
  CREATE INDEX "_ride_trips_v_version_version_updated_at_idx" ON "_ride_trips_v" USING btree ("version_updated_at");
  CREATE INDEX "_ride_trips_v_version_version_created_at_idx" ON "_ride_trips_v" USING btree ("version_created_at");
  CREATE INDEX "_ride_trips_v_created_at_idx" ON "_ride_trips_v" USING btree ("created_at");
  CREATE INDEX "_ride_trips_v_updated_at_idx" ON "_ride_trips_v" USING btree ("updated_at");
  CREATE INDEX "_ride_trips_v_rels_order_idx" ON "_ride_trips_v_rels" USING btree ("order");
  CREATE INDEX "_ride_trips_v_rels_parent_idx" ON "_ride_trips_v_rels" USING btree ("parent_id");
  CREATE INDEX "_ride_trips_v_rels_path_idx" ON "_ride_trips_v_rels" USING btree ("path");
  CREATE INDEX "_ride_trips_v_rels_admins_id_idx" ON "_ride_trips_v_rels" USING btree ("admins_id");
  CREATE INDEX "_ride_trips_v_rels_users_id_idx" ON "_ride_trips_v_rels" USING btree ("users_id");
  CREATE INDEX "ride_bookings_trip_idx" ON "ride_bookings" USING btree ("trip_id");
  CREATE INDEX "ride_bookings_rider_idx" ON "ride_bookings" USING btree ("rider_id");
  CREATE UNIQUE INDEX "ride_bookings_rider_trip_key_idx" ON "ride_bookings" USING btree ("rider_trip_key");
  CREATE INDEX "ride_bookings_updated_at_idx" ON "ride_bookings" USING btree ("updated_at");
  CREATE INDEX "ride_bookings_created_at_idx" ON "ride_bookings" USING btree ("created_at");
  CREATE INDEX "ride_bookings_rels_order_idx" ON "ride_bookings_rels" USING btree ("order");
  CREATE INDEX "ride_bookings_rels_parent_idx" ON "ride_bookings_rels" USING btree ("parent_id");
  CREATE INDEX "ride_bookings_rels_path_idx" ON "ride_bookings_rels" USING btree ("path");
  CREATE INDEX "ride_bookings_rels_admins_id_idx" ON "ride_bookings_rels" USING btree ("admins_id");
  CREATE INDEX "ride_bookings_rels_users_id_idx" ON "ride_bookings_rels" USING btree ("users_id");
  CREATE INDEX "_ride_bookings_v_parent_idx" ON "_ride_bookings_v" USING btree ("parent_id");
  CREATE INDEX "_ride_bookings_v_version_version_trip_idx" ON "_ride_bookings_v" USING btree ("version_trip_id");
  CREATE INDEX "_ride_bookings_v_version_version_rider_idx" ON "_ride_bookings_v" USING btree ("version_rider_id");
  CREATE INDEX "_ride_bookings_v_version_version_rider_trip_key_idx" ON "_ride_bookings_v" USING btree ("version_rider_trip_key");
  CREATE INDEX "_ride_bookings_v_version_version_updated_at_idx" ON "_ride_bookings_v" USING btree ("version_updated_at");
  CREATE INDEX "_ride_bookings_v_version_version_created_at_idx" ON "_ride_bookings_v" USING btree ("version_created_at");
  CREATE INDEX "_ride_bookings_v_created_at_idx" ON "_ride_bookings_v" USING btree ("created_at");
  CREATE INDEX "_ride_bookings_v_updated_at_idx" ON "_ride_bookings_v" USING btree ("updated_at");
  CREATE INDEX "_ride_bookings_v_rels_order_idx" ON "_ride_bookings_v_rels" USING btree ("order");
  CREATE INDEX "_ride_bookings_v_rels_parent_idx" ON "_ride_bookings_v_rels" USING btree ("parent_id");
  CREATE INDEX "_ride_bookings_v_rels_path_idx" ON "_ride_bookings_v_rels" USING btree ("path");
  CREATE INDEX "_ride_bookings_v_rels_admins_id_idx" ON "_ride_bookings_v_rels" USING btree ("admins_id");
  CREATE INDEX "_ride_bookings_v_rels_users_id_idx" ON "_ride_bookings_v_rels" USING btree ("users_id");
  CREATE INDEX "packages_sender_idx" ON "packages" USING btree ("sender_id");
  CREATE INDEX "packages_updated_at_idx" ON "packages" USING btree ("updated_at");
  CREATE INDEX "packages_created_at_idx" ON "packages" USING btree ("created_at");
  CREATE INDEX "packages_rels_order_idx" ON "packages_rels" USING btree ("order");
  CREATE INDEX "packages_rels_parent_idx" ON "packages_rels" USING btree ("parent_id");
  CREATE INDEX "packages_rels_path_idx" ON "packages_rels" USING btree ("path");
  CREATE INDEX "packages_rels_admins_id_idx" ON "packages_rels" USING btree ("admins_id");
  CREATE INDEX "packages_rels_users_id_idx" ON "packages_rels" USING btree ("users_id");
  CREATE INDEX "_packages_v_parent_idx" ON "_packages_v" USING btree ("parent_id");
  CREATE INDEX "_packages_v_version_version_sender_idx" ON "_packages_v" USING btree ("version_sender_id");
  CREATE INDEX "_packages_v_version_version_updated_at_idx" ON "_packages_v" USING btree ("version_updated_at");
  CREATE INDEX "_packages_v_version_version_created_at_idx" ON "_packages_v" USING btree ("version_created_at");
  CREATE INDEX "_packages_v_created_at_idx" ON "_packages_v" USING btree ("created_at");
  CREATE INDEX "_packages_v_updated_at_idx" ON "_packages_v" USING btree ("updated_at");
  CREATE INDEX "_packages_v_rels_order_idx" ON "_packages_v_rels" USING btree ("order");
  CREATE INDEX "_packages_v_rels_parent_idx" ON "_packages_v_rels" USING btree ("parent_id");
  CREATE INDEX "_packages_v_rels_path_idx" ON "_packages_v_rels" USING btree ("path");
  CREATE INDEX "_packages_v_rels_admins_id_idx" ON "_packages_v_rels" USING btree ("admins_id");
  CREATE INDEX "_packages_v_rels_users_id_idx" ON "_packages_v_rels" USING btree ("users_id");
  CREATE INDEX "package_bookings_package_idx" ON "package_bookings" USING btree ("package_id");
  CREATE INDEX "package_bookings_courier_idx" ON "package_bookings" USING btree ("courier_id");
  CREATE INDEX "package_bookings_sender_idx" ON "package_bookings" USING btree ("sender_id");
  CREATE UNIQUE INDEX "package_bookings_booking_key_idx" ON "package_bookings" USING btree ("booking_key");
  CREATE INDEX "package_bookings_updated_at_idx" ON "package_bookings" USING btree ("updated_at");
  CREATE INDEX "package_bookings_created_at_idx" ON "package_bookings" USING btree ("created_at");
  CREATE INDEX "package_bookings_rels_order_idx" ON "package_bookings_rels" USING btree ("order");
  CREATE INDEX "package_bookings_rels_parent_idx" ON "package_bookings_rels" USING btree ("parent_id");
  CREATE INDEX "package_bookings_rels_path_idx" ON "package_bookings_rels" USING btree ("path");
  CREATE INDEX "package_bookings_rels_admins_id_idx" ON "package_bookings_rels" USING btree ("admins_id");
  CREATE INDEX "package_bookings_rels_users_id_idx" ON "package_bookings_rels" USING btree ("users_id");
  CREATE INDEX "_package_bookings_v_parent_idx" ON "_package_bookings_v" USING btree ("parent_id");
  CREATE INDEX "_package_bookings_v_version_version_package_idx" ON "_package_bookings_v" USING btree ("version_package_id");
  CREATE INDEX "_package_bookings_v_version_version_courier_idx" ON "_package_bookings_v" USING btree ("version_courier_id");
  CREATE INDEX "_package_bookings_v_version_version_sender_idx" ON "_package_bookings_v" USING btree ("version_sender_id");
  CREATE INDEX "_package_bookings_v_version_version_booking_key_idx" ON "_package_bookings_v" USING btree ("version_booking_key");
  CREATE INDEX "_package_bookings_v_version_version_updated_at_idx" ON "_package_bookings_v" USING btree ("version_updated_at");
  CREATE INDEX "_package_bookings_v_version_version_created_at_idx" ON "_package_bookings_v" USING btree ("version_created_at");
  CREATE INDEX "_package_bookings_v_created_at_idx" ON "_package_bookings_v" USING btree ("created_at");
  CREATE INDEX "_package_bookings_v_updated_at_idx" ON "_package_bookings_v" USING btree ("updated_at");
  CREATE INDEX "_package_bookings_v_rels_order_idx" ON "_package_bookings_v_rels" USING btree ("order");
  CREATE INDEX "_package_bookings_v_rels_parent_idx" ON "_package_bookings_v_rels" USING btree ("parent_id");
  CREATE INDEX "_package_bookings_v_rels_path_idx" ON "_package_bookings_v_rels" USING btree ("path");
  CREATE INDEX "_package_bookings_v_rels_admins_id_idx" ON "_package_bookings_v_rels" USING btree ("admins_id");
  CREATE INDEX "_package_bookings_v_rels_users_id_idx" ON "_package_bookings_v_rels" USING btree ("users_id");
  CREATE INDEX "notifications_owner_idx" ON "notifications" USING btree ("owner_id");
  CREATE INDEX "notifications_updated_at_idx" ON "notifications" USING btree ("updated_at");
  CREATE INDEX "notifications_created_at_idx" ON "notifications" USING btree ("created_at");
  CREATE INDEX "notifications_rels_order_idx" ON "notifications_rels" USING btree ("order");
  CREATE INDEX "notifications_rels_parent_idx" ON "notifications_rels" USING btree ("parent_id");
  CREATE INDEX "notifications_rels_path_idx" ON "notifications_rels" USING btree ("path");
  CREATE INDEX "notifications_rels_admins_id_idx" ON "notifications_rels" USING btree ("admins_id");
  CREATE INDEX "notifications_rels_users_id_idx" ON "notifications_rels" USING btree ("users_id");
  CREATE INDEX "_notifications_v_parent_idx" ON "_notifications_v" USING btree ("parent_id");
  CREATE INDEX "_notifications_v_version_version_owner_idx" ON "_notifications_v" USING btree ("version_owner_id");
  CREATE INDEX "_notifications_v_version_version_updated_at_idx" ON "_notifications_v" USING btree ("version_updated_at");
  CREATE INDEX "_notifications_v_version_version_created_at_idx" ON "_notifications_v" USING btree ("version_created_at");
  CREATE INDEX "_notifications_v_created_at_idx" ON "_notifications_v" USING btree ("created_at");
  CREATE INDEX "_notifications_v_updated_at_idx" ON "_notifications_v" USING btree ("updated_at");
  CREATE INDEX "_notifications_v_rels_order_idx" ON "_notifications_v_rels" USING btree ("order");
  CREATE INDEX "_notifications_v_rels_parent_idx" ON "_notifications_v_rels" USING btree ("parent_id");
  CREATE INDEX "_notifications_v_rels_path_idx" ON "_notifications_v_rels" USING btree ("path");
  CREATE INDEX "_notifications_v_rels_admins_id_idx" ON "_notifications_v_rels" USING btree ("admins_id");
  CREATE INDEX "_notifications_v_rels_users_id_idx" ON "_notifications_v_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_admins_id_idx" ON "payload_locked_documents_rels" USING btree ("admins_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_folders_id_idx" ON "payload_locked_documents_rels" USING btree ("folders_id");
  CREATE INDEX "payload_locked_documents_rels_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("tags_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_bus_departures_id_idx" ON "payload_locked_documents_rels" USING btree ("bus_departures_id");
  CREATE INDEX "payload_locked_documents_rels_bus_bookings_id_idx" ON "payload_locked_documents_rels" USING btree ("bus_bookings_id");
  CREATE INDEX "payload_locked_documents_rels_wallet_transactions_id_idx" ON "payload_locked_documents_rels" USING btree ("wallet_transactions_id");
  CREATE INDEX "payload_locked_documents_rels_ride_trips_id_idx" ON "payload_locked_documents_rels" USING btree ("ride_trips_id");
  CREATE INDEX "payload_locked_documents_rels_ride_bookings_id_idx" ON "payload_locked_documents_rels" USING btree ("ride_bookings_id");
  CREATE INDEX "payload_locked_documents_rels_packages_id_idx" ON "payload_locked_documents_rels" USING btree ("packages_id");
  CREATE INDEX "payload_locked_documents_rels_package_bookings_id_idx" ON "payload_locked_documents_rels" USING btree ("package_bookings_id");
  CREATE INDEX "payload_locked_documents_rels_notifications_id_idx" ON "payload_locked_documents_rels" USING btree ("notifications_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_admins_id_idx" ON "payload_preferences_rels" USING btree ("admins_id");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_entity_slug_idx" ON "payload_llm_instructions" USING btree ("entity_slug");
  CREATE INDEX "payload_llm_instructions_updated_at_idx" ON "payload_llm_instructions" USING btree ("updated_at");
  CREATE INDEX "payload_llm_instructions_created_at_idx" ON "payload_llm_instructions" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_rels_order_idx" ON "payload_llm_instructions_rels" USING btree ("order");
  CREATE INDEX "payload_llm_instructions_rels_parent_idx" ON "payload_llm_instructions_rels" USING btree ("parent_id");
  CREATE INDEX "payload_llm_instructions_rels_path_idx" ON "payload_llm_instructions_rels" USING btree ("path");
  CREATE INDEX "payload_llm_instructions_rels_admins_id_idx" ON "payload_llm_instructions_rels" USING btree ("admins_id");
  CREATE INDEX "payload_llm_instructions_rels_users_id_idx" ON "payload_llm_instructions_rels" USING btree ("users_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "admins_sessions" CASCADE;
  DROP TABLE "admins" CASCADE;
  DROP TABLE "admins_rels" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "media_rels" CASCADE;
  DROP TABLE "_media_v" CASCADE;
  DROP TABLE "_media_v_rels" CASCADE;
  DROP TABLE "folders" CASCADE;
  DROP TABLE "folders_rels" CASCADE;
  DROP TABLE "_folders_v" CASCADE;
  DROP TABLE "_folders_v_rels" CASCADE;
  DROP TABLE "tags" CASCADE;
  DROP TABLE "tags_rels" CASCADE;
  DROP TABLE "_tags_v" CASCADE;
  DROP TABLE "_tags_v_rels" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "users_rels" CASCADE;
  DROP TABLE "_users_v_version_sessions" CASCADE;
  DROP TABLE "_users_v" CASCADE;
  DROP TABLE "_users_v_rels" CASCADE;
  DROP TABLE "bus_departures" CASCADE;
  DROP TABLE "bus_departures_rels" CASCADE;
  DROP TABLE "_bus_departures_v" CASCADE;
  DROP TABLE "_bus_departures_v_rels" CASCADE;
  DROP TABLE "bus_bookings" CASCADE;
  DROP TABLE "bus_bookings_rels" CASCADE;
  DROP TABLE "_bus_bookings_v" CASCADE;
  DROP TABLE "_bus_bookings_v_rels" CASCADE;
  DROP TABLE "wallet_transactions" CASCADE;
  DROP TABLE "wallet_transactions_rels" CASCADE;
  DROP TABLE "_wallet_transactions_v" CASCADE;
  DROP TABLE "_wallet_transactions_v_rels" CASCADE;
  DROP TABLE "ride_trips" CASCADE;
  DROP TABLE "ride_trips_rels" CASCADE;
  DROP TABLE "_ride_trips_v" CASCADE;
  DROP TABLE "_ride_trips_v_rels" CASCADE;
  DROP TABLE "ride_bookings" CASCADE;
  DROP TABLE "ride_bookings_rels" CASCADE;
  DROP TABLE "_ride_bookings_v" CASCADE;
  DROP TABLE "_ride_bookings_v_rels" CASCADE;
  DROP TABLE "packages" CASCADE;
  DROP TABLE "packages_rels" CASCADE;
  DROP TABLE "_packages_v" CASCADE;
  DROP TABLE "_packages_v_rels" CASCADE;
  DROP TABLE "package_bookings" CASCADE;
  DROP TABLE "package_bookings_rels" CASCADE;
  DROP TABLE "_package_bookings_v" CASCADE;
  DROP TABLE "_package_bookings_v_rels" CASCADE;
  DROP TABLE "notifications" CASCADE;
  DROP TABLE "notifications_rels" CASCADE;
  DROP TABLE "_notifications_v" CASCADE;
  DROP TABLE "_notifications_v_rels" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "payload_llm_instructions" CASCADE;
  DROP TABLE "payload_llm_instructions_rels" CASCADE;
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_wallet_transactions_kind";
  DROP TYPE "public"."enum__wallet_transactions_v_version_kind";
  DROP TYPE "public"."enum_ride_bookings_status";
  DROP TYPE "public"."enum__ride_bookings_v_version_status";
  DROP TYPE "public"."enum_packages_status";
  DROP TYPE "public"."enum__packages_v_version_status";
  DROP TYPE "public"."enum_package_bookings_status";
  DROP TYPE "public"."enum__package_bookings_v_version_status";
  DROP TYPE "public"."enum_notifications_kind";
  DROP TYPE "public"."enum__notifications_v_version_kind";
  DROP TYPE "public"."enum_payload_llm_instructions_entity_type";`)
}
