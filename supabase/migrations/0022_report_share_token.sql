-- 0022_report_share_token.sql
-- Shareable read-only report links.
--
-- A report can be published to an unguessable, revocable URL (/r/<token>) that
-- is viewable without a login. The token IS the authorization: the public route
-- resolves the report by this column via the service-role client with NO
-- workspace scoping, so the column must be unique when set. NULL = not shared.
--
-- Presentation/access only — no computed value depends on it.

alter table reports add column if not exists share_token text;

-- Unique only among shared reports; many reports may sit unshared (NULL).
create unique index if not exists reports_share_token_key
  on reports (share_token)
  where share_token is not null;
