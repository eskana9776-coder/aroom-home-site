
import { readFileSync } from 'node:fs';

export default async ({ req, res, log, error }) => {
  try {
    log("AROOM HOME started");

    const html = readFileSync(
      new URL('./index.html', import.meta.url),
      'utf8'
    );

    return res.text(html, 200, {
      'content-type': 'text/html; charset=utf-8'
    });

  } catch (e) {
    error(String(e));
    return res.text('خطا در بارگذاری صفحه اصلی ارم هوم', 500);
  }
};
