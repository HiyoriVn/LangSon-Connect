import { json } from '../../_lib/http';
import { getTranslationConfig } from '../../_lib/translation';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  return json({
    ok: true,
    ...getTranslationConfig(context.env),
  });
};
