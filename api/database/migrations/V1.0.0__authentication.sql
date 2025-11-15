CREATE TABLE public.users (
	id uuid NOT NULL,
	email varchar(255) NOT NULL,
	username varchar(50) NOT NULL,
	password_hash varchar(255),
	first_name varchar(100) NOT NULL,
	last_name varchar(100) NOT NULL,
	date_of_birth date NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT users_pk PRIMARY KEY (id)
);

-- object: public.user_providers | type: TABLE --
-- DROP TABLE IF EXISTS public.user_providers CASCADE;
CREATE TABLE public.user_providers (
	id uuid NOT NULL,
	user_id uuid NOT NULL,
	provider varchar(50) NOT NULL,
	access_token text,
	refresh_token text,
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT user_providers_pk PRIMARY KEY (id)
);

-- object: public.refresh_tokens | type: TABLE --
-- DROP TABLE IF EXISTS public.refresh_tokens CASCADE;
CREATE TABLE public.refresh_tokens (
	id uuid NOT NULL,
	user_id uuid NOT NULL,
	token varchar(500),
	expires_at timestamp NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT refresh_tokens_pk PRIMARY KEY (id)
);

-- object: users_fk | type: CONSTRAINT --
-- ALTER TABLE public.user_providers DROP CONSTRAINT IF EXISTS users_fk CASCADE;
ALTER TABLE public.user_providers ADD CONSTRAINT users_fk FOREIGN KEY (user_id)
REFERENCES public.users (id) MATCH SIMPLE
ON DELETE CASCADE ON UPDATE CASCADE;
-- ddl-end --

-- object: user_refresh_tokens_pk | type: CONSTRAINT --
-- ALTER TABLE public.refresh_tokens DROP CONSTRAINT IF EXISTS user_refresh_tokens_pk CASCADE;
ALTER TABLE public.refresh_tokens ADD CONSTRAINT user_refresh_tokens_pk FOREIGN KEY (user_id)
REFERENCES public.users (id) MATCH SIMPLE
ON DELETE CASCADE ON UPDATE CASCADE;
-- ddl-end --