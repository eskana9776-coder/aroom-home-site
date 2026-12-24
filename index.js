
export default async ({ req, res, log, error }) => {
  try {
    log("AROOM HOME started");

    const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AROOM HOME | ارم هوم</title>
</head>
<body>
<h1>ارم هوم</h1>
<p>خانه‌ای برای انتخاب بهتر</p>
<p>سامانه املاک ارم هوم فعال است.</p>
</body>
</html>`;

    return res.text(html, 200, {
      "content-type": "text/html; charset=utf-8"
    });
  } catch (e) {
    error(String(e));
    return res.text("خطا در اجرای ارم هوم", 500);
  }
};
