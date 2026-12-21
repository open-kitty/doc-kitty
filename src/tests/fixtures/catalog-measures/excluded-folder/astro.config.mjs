// @ts-check
// The site config of the `excluded-folder` fixture (#436): it leaves `archive/`
// out of the build, so neither the build nor `validate-catalog` checks the page
// there, whose measure id and citation key are unknown. Evaluated by the gate.
import { defineDocKittyIntegrations } from '@open-kitty/doc-toolkit/config';

export default {
  integrations: defineDocKittyIntegrations({ title: 'Excluded folder fixture', exclude: ['archive'] }),
};
