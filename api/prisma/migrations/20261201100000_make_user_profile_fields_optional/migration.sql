-- US-080: email sign-up only requires email + password; profile fields are completed later.
ALTER TABLE "users" ALTER COLUMN "first_name" DROP NOT NULL,
ALTER COLUMN "last_name" DROP NOT NULL,
ALTER COLUMN "date_of_birth" DROP NOT NULL;
