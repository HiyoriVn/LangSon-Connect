import { applySecurityHeaders, errorResponse, validateCsrf } from '../_lib/http';
import type { Env } from '../_lib/types';

export const onRequest: PagesFunction<Env> = async context => {
  const csrfError = validateCsrf(context.request, context.env);
  if (csrfError) {
    return csrfError;
  }

  try {
    const response = await context.next();
    return applySecurityHeaders(response);
  } catch (err) {
    console.error('[api-error]', err);
    return errorResponse(500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.');
  }
};
