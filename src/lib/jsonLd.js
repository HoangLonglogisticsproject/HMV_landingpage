/** JSON-LD (schema.org) as a string that is safe inside <script>. */
export const jsonLd = data => JSON.stringify({ '@context': 'https://schema.org', ...data }).replaceAll('<', String.raw`\u003c`);
