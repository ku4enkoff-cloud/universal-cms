import { createCmsAdapter } from '@universal-cms/adapter';

export const cms = createCmsAdapter({
  baseUrl: import.meta.env.VITE_CMS_API ?? '/api/v1',
});
