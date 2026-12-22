# Supabase setup

The current step-by-step instructions are in **[SETUP.md](SETUP.md), steps 1–2**. They cover the menu database, pickup-order migration, owner login, private settings and publication.

For an existing installation, apply only unapplied migrations, then rerun `supabase/seed.sql`. The seed has separate batches for the original menu, Special Sandwiches, breakfast board and owner-confirmed prices. Replaying it never restores deleted defaults or overwrites existing non-null owner prices.

Use the owner dashboard for changes after import. Database price changes appear on the next menu refresh and are checked again at checkout. Saving a full recipe edit returns the item to draft; the quick price/availability control preserves publication.

Supabase is PostgreSQL, not MySQL. Use its SQL Editor or the Supabase CLI, not MySQL Workbench. The local CLI configuration does not select a remote project. Never reset a database containing data you need to keep.

Technical behavior and access boundaries: [ORDERING-ARCHITECTURE.md](ORDERING-ARCHITECTURE.md). Test commands: [TESTING.md](TESTING.md).
