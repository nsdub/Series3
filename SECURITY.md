# Security

## Reporting

There is no private contact for this project. If you find a problem, open an issue that names the
affected area without including a working exploit, or send a pull request with the fix.

## The sync model, and what counts as a vulnerability

There are no accounts. A sync code (15 Crockford base32 characters, about 75 bits from the platform
CSPRNG) identifies one progress document, and anyone holding the code can read, overwrite and
delete that document. This is deliberate: the document holds exam practice statistics and nothing
that identifies a person.

In scope:

- Reading or writing a progress document without its code
- Guessing or enumerating codes faster than brute force over 75 bits allows
- Storing data through `/api/sync` that is not a valid progress document, or beyond the size and
  record limits in `src/lib/state-schema.ts`
- Anything that exposes the Blob store token or lets a request reach storage other than
  `progress/<code>.json`
- Script injection through content or through a synced document

Out of scope:

- Someone who has been given a code using it. That is how sharing across devices works.
- Rate limiting across a whole deployment. The function limits per instance; the deployment-wide
  limit is the host's firewall configuration (see the README).
