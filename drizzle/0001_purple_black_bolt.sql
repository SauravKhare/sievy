CREATE TYPE "public"."application_status" AS ENUM('saved', 'applied', 'heard_back', 'interviewing', 'rejected', 'offer');--> statement-breakpoint
CREATE TYPE "public"."employment_type" AS ENUM('full_time', 'part_time', 'contract', 'internship');--> statement-breakpoint
CREATE TYPE "public"."interview_type" AS ENUM('phone', 'technical', 'onsite', 'virtual');--> statement-breakpoint
CREATE TYPE "public"."salary_period" AS ENUM('hourly', 'monthly', 'yearly');--> statement-breakpoint
CREATE TYPE "public"."skill_level" AS ENUM('beginner', 'working', 'proficient', 'expert');--> statement-breakpoint
CREATE TYPE "public"."work_mode" AS ENUM('remote', 'hybrid', 'onsite');--> statement-breakpoint
CREATE TABLE "application_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"job_application_id" uuid NOT NULL,
	"status" "application_status" NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"note" text,
	"mutation_id" text
);
--> statement-breakpoint
CREATE TABLE "company" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"normalized_name" text NOT NULL,
	"website" text,
	"careers_url" text,
	"industry" text,
	"size" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contact" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"job_application_id" uuid NOT NULL,
	"name" text NOT NULL,
	"role" text,
	"email" text,
	"phone" text,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "interview" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"job_application_id" uuid NOT NULL,
	"round" integer NOT NULL,
	"type" "interview_type" NOT NULL,
	"scheduled_at" text,
	"outcome" text,
	"notes" text,
	CONSTRAINT "interview_round_check" CHECK ("interview"."round" > 0)
);
--> statement-breakpoint
CREATE TABLE "job_application" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"company_id" uuid NOT NULL,
	"position" text NOT NULL,
	"job_url" text,
	"job_description" text,
	"location" text,
	"work_mode" "work_mode",
	"employment_type" "employment_type",
	"salary_min" double precision,
	"salary_max" double precision,
	"salary_currency" text,
	"salary_period" "salary_period",
	"expected_salary" double precision,
	"equity" text,
	"bonus" text,
	"benefits" text,
	"source" text,
	"applied_date" date,
	"status" "application_status" DEFAULT 'saved' NOT NULL,
	"status_changed_at" timestamp with time zone,
	"next_follow_up_date" date,
	"notes" text,
	"version" integer DEFAULT 1 NOT NULL,
	"last_mutation_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_application_salary_check" CHECK ("job_application"."salary_min" is null or "job_application"."salary_max" is null or "job_application"."salary_min" <= "job_application"."salary_max"),
	CONSTRAINT "job_application_version_check" CHECK ("job_application"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "job_skill" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"job_application_id" uuid NOT NULL,
	"name" text NOT NULL,
	"normalized" text NOT NULL,
	"required" boolean DEFAULT true NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resume" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"headline" text DEFAULT '' NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"contact" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"template_id" text DEFAULT 'ats-single' NOT NULL,
	"header_fields" jsonb DEFAULT '{"headline":true,"location":true,"phone":true,"email":true,"links":true}'::jsonb NOT NULL,
	"section_visibility" jsonb DEFAULT '{"summary":true,"contact":true,"experience":true,"education":true,"skills":true,"projects":true,"certifications":true,"languages":true}'::jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"last_mutation_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resume_version_check" CHECK ("resume"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "resume_certification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"resume_id" uuid NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"issuer" text,
	"issued_date" text,
	"link" text,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resume_education" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"resume_id" uuid NOT NULL,
	"school" text DEFAULT '' NOT NULL,
	"degree" text,
	"field" text,
	"location" text,
	"start_date" text,
	"end_date" text,
	"gpa" text,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resume_experience" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"resume_id" uuid NOT NULL,
	"company" text DEFAULT '' NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"location" text,
	"start_date" text,
	"end_date" text,
	"current" boolean DEFAULT false NOT NULL,
	"description" text,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resume_language" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"resume_id" uuid NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"proficiency" text,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resume_project" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"resume_id" uuid NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"description" text,
	"tech_stack" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"link" text,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resume_skill" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"resume_id" uuid NOT NULL,
	"name" text NOT NULL,
	"normalized" text NOT NULL,
	"category" text,
	"level" "skill_level",
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tailored_resume" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"master_resume_id" uuid NOT NULL,
	"job_application_id" uuid,
	"name" text NOT NULL,
	"current_version" integer DEFAULT 0 NOT NULL,
	"last_mutation_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tailored_resume_version_check" CHECK ("tailored_resume"."current_version" >= 0)
);
--> statement-breakpoint
CREATE TABLE "tailored_resume_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"tailored_resume_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"data" jsonb NOT NULL,
	"file_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tailored_resume_version_number_check" CHECK ("tailored_resume_version"."version" > 0)
);
--> statement-breakpoint
ALTER TABLE "application_status_history" ADD CONSTRAINT "application_status_history_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_status_history" ADD CONSTRAINT "application_status_history_job_application_id_job_application_id_fk" FOREIGN KEY ("job_application_id") REFERENCES "public"."job_application"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company" ADD CONSTRAINT "company_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact" ADD CONSTRAINT "contact_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact" ADD CONSTRAINT "contact_job_application_id_job_application_id_fk" FOREIGN KEY ("job_application_id") REFERENCES "public"."job_application"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview" ADD CONSTRAINT "interview_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview" ADD CONSTRAINT "interview_job_application_id_job_application_id_fk" FOREIGN KEY ("job_application_id") REFERENCES "public"."job_application"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_application" ADD CONSTRAINT "job_application_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_application" ADD CONSTRAINT "job_application_company_id_company_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."company"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_skill" ADD CONSTRAINT "job_skill_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_skill" ADD CONSTRAINT "job_skill_job_application_id_job_application_id_fk" FOREIGN KEY ("job_application_id") REFERENCES "public"."job_application"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume" ADD CONSTRAINT "resume_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_certification" ADD CONSTRAINT "resume_certification_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_certification" ADD CONSTRAINT "resume_certification_resume_id_resume_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resume"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_education" ADD CONSTRAINT "resume_education_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_education" ADD CONSTRAINT "resume_education_resume_id_resume_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resume"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_experience" ADD CONSTRAINT "resume_experience_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_experience" ADD CONSTRAINT "resume_experience_resume_id_resume_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resume"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_language" ADD CONSTRAINT "resume_language_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_language" ADD CONSTRAINT "resume_language_resume_id_resume_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resume"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_project" ADD CONSTRAINT "resume_project_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_project" ADD CONSTRAINT "resume_project_resume_id_resume_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resume"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_skill" ADD CONSTRAINT "resume_skill_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_skill" ADD CONSTRAINT "resume_skill_resume_id_resume_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resume"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tailored_resume" ADD CONSTRAINT "tailored_resume_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tailored_resume" ADD CONSTRAINT "tailored_resume_master_resume_id_resume_id_fk" FOREIGN KEY ("master_resume_id") REFERENCES "public"."resume"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tailored_resume" ADD CONSTRAINT "tailored_resume_job_application_id_job_application_id_fk" FOREIGN KEY ("job_application_id") REFERENCES "public"."job_application"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tailored_resume_version" ADD CONSTRAINT "tailored_resume_version_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tailored_resume_version" ADD CONSTRAINT "tailored_resume_version_tailored_resume_id_tailored_resume_id_fk" FOREIGN KEY ("tailored_resume_id") REFERENCES "public"."tailored_resume"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "application_status_history_job_idx" ON "application_status_history" USING btree ("job_application_id","changed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "company_user_name_unique" ON "company" USING btree ("user_id","normalized_name");--> statement-breakpoint
CREATE INDEX "contact_job_idx" ON "contact" USING btree ("job_application_id");--> statement-breakpoint
CREATE INDEX "interview_job_idx" ON "interview" USING btree ("job_application_id","round");--> statement-breakpoint
CREATE INDEX "job_application_user_updated_idx" ON "job_application" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "job_application_user_status_idx" ON "job_application" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "job_application_company_idx" ON "job_application" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "job_application_follow_up_idx" ON "job_application" USING btree ("user_id","next_follow_up_date");--> statement-breakpoint
CREATE UNIQUE INDEX "job_skill_name_unique" ON "job_skill" USING btree ("job_application_id","normalized");--> statement-breakpoint
CREATE UNIQUE INDEX "resume_user_unique" ON "resume" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "resume_certification_resume_idx" ON "resume_certification" USING btree ("resume_id","sort_order");--> statement-breakpoint
CREATE INDEX "resume_education_resume_idx" ON "resume_education" USING btree ("resume_id","sort_order");--> statement-breakpoint
CREATE INDEX "resume_experience_resume_idx" ON "resume_experience" USING btree ("resume_id","sort_order");--> statement-breakpoint
CREATE INDEX "resume_language_resume_idx" ON "resume_language" USING btree ("resume_id","sort_order");--> statement-breakpoint
CREATE INDEX "resume_project_resume_idx" ON "resume_project" USING btree ("resume_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "resume_skill_name_unique" ON "resume_skill" USING btree ("resume_id","normalized");--> statement-breakpoint
CREATE UNIQUE INDEX "tailored_resume_job_unique" ON "tailored_resume" USING btree ("job_application_id");--> statement-breakpoint
CREATE INDEX "tailored_resume_user_updated_idx" ON "tailored_resume" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "tailored_resume_version_unique" ON "tailored_resume_version" USING btree ("tailored_resume_id","version");