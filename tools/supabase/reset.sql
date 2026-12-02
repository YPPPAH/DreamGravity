-- Starts the whole game again: every save, every card and every card number is erased, and the next
-- card of each design is #1. Run it once when moving to the server-run game (the saves and numbers
-- made before it were written by browsers and cannot be trusted), and never again after players
-- have real games.
truncate public.saves, public.cards, public.serials;
