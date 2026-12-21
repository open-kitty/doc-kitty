import { llmsTxtRoute } from '@open-kitty/doc-toolkit/routes';

export const GET = llmsTxtRoute({
  title: 'DocKitty Example',
  description: 'A minimal docsite built with DocKitty.',
  // #265: free text between the summary and the index, read from the site root.
  preamble: { file: 'llms-preamble.md' },
});
