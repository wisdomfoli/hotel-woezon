-- btree_gist permet de mélanger « = » et « && » dans une contrainte d'exclusion.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  first_name text NOT NULL,
  last_name text NOT NULL,
  phone text NOT NULL,
  role text NOT NULL DEFAULT 'guest' CHECK (role IN ('guest', 'staff')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Seule l'empreinte du jeton est gardée : une fuite de la base ne donne aucune session.
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);

CREATE TABLE rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('standard', 'luxe', 'suite')),
  price_per_night integer NOT NULL CHECK (price_per_night > 0),
  max_adults integer NOT NULL CHECK (max_adults > 0),
  max_children integer NOT NULL CHECK (max_children >= 0),
  bed text NOT NULL,
  surface integer NOT NULL CHECK (surface > 0),
  description text NOT NULL,
  amenities text[] NOT NULL DEFAULT '{}',
  photos text[] NOT NULL CHECK (cardinality(photos) > 0),
  is_open boolean NOT NULL DEFAULT true
);

CREATE TABLE bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  room_id uuid NOT NULL REFERENCES rooms (id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  arrival date NOT NULL,
  departure date NOT NULL,
  adults integer NOT NULL CHECK (adults > 0),
  children integer NOT NULL CHECK (children >= 0),
  -- Prix figé à la réservation : changer le tarif d'une chambre ne touche pas les séjours vendus.
  price_per_night integer NOT NULL CHECK (price_per_night > 0),
  total_price integer NOT NULL CHECK (total_price > 0),
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (departure > arrival),
  -- Deux séjours confirmés ne peuvent pas se chevaucher dans la même chambre, même si deux
  -- demandes arrivent en même temps. '[)' laisse libre le jour du départ.
  CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
    room_id WITH =,
    daterange(arrival, departure, '[)') WITH &&
  ) WHERE (status = 'confirmed')
);
CREATE INDEX bookings_user_id_idx ON bookings (user_id);
CREATE INDEX bookings_arrival_idx ON bookings (arrival);
