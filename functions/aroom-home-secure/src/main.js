
import { Client, Account, TablesDB, ID, Query } from "node-appwrite";

export default async ({ req, res, log, error }) => {
  try {
    const endpoint =
      process.env.APPWRITE_ENDPOINT ||
      process.env.APPWRITE_FUNCTION_API_ENDPOINT;

    const projectId = process.env.APPWRITE_FUNCTION_PROJECT_ID;
    const databaseId = process.env.DATABASE_ID;
    const tableId = process.env.TABLE_ID;
    const apiKey = process.env.APPWRITE_API_KEY;
    const adminId = process.env.ADMIN_USER_ID;

    if (!endpoint || !projectId || !databaseId || !tableId || !apiKey) {
      return res.json({
        success: false,
        message: "تنظیمات امن سرور کامل نیست."
      });
    }

    const serverClient = new Client()
      .setEndpoint(endpoint)
      .setProject(projectId)
      .setKey(apiKey);

    const db = new TablesDB(serverClient);
    const action = req.bodyJson?.action;

    // نمایش آگهی‌های تأییدشده
    if (action === "list") {
      const result = await db.listRows({
        databaseId,
        tableId,
        queries: [
          Query.equal("status", "approved"),
          Query.limit(100)
        ]
      });

      const rows = result.rows.map(row => ({
        $id: row.$id,
        title: row.title,
        city: row.city,
        area: row.area,
        bedrooms: row.bedrooms,
        price: row.price,
        property_type: row.property_type
      }));

      return res.json({ success: true, rows });
    }

    // احراز هویت کاربر
    const jwt = req.headers["x-appwrite-user-jwt"];

    if (!jwt) {
      return res.json({
        success: false,
        message: "ابتدا وارد حساب کاربری شوید."
      });
    }

    const userClient = new Client()
      .setEndpoint(endpoint)
      .setProject(projectId)
      .setJWT(jwt);

    const account = new Account(userClient);
    const user = await account.get();

    // ثبت آگهی برای بررسی مدیر
    if (action === "submit") {
      const data = req.bodyJson?.property || {};

      const area = Number(data.area);
      const price = Number(data.price);
      const bedrooms = Number(data.bedrooms || 0);

      if (
        !data.title ||
        !data.city ||
        !Number.isFinite(area) ||
        area <= 0 ||
        !Number.isFinite(price) ||
        price <= 0 ||
        !Number.isFinite(bedrooms) ||
        bedrooms < 0
      ) {
        return res.json({
          success: false,
          message: "عنوان، شهر، متراژ و قیمت معتبر الزامی است."
        });
      }

      const row = await db.createRow({
        databaseId,
        tableId,
        rowId: ID.unique(),
        data: {
          title: String(data.title).slice(0, 150),
          city: String(data.city).slice(0, 100),
          area,
          price,
          bedrooms,
          name: String(data.name || "").slice(0, 100),
          owner_name: String(data.owner_name || "").slice(0, 100),
          phone: String(data.phone || "").slice(0, 30),
          property_type: String(data.property_type || "").slice(0, 50),
          description: String(data.description || "").slice(0, 2000),
          user_id: user.$id,
          owner_id: user.$id,
          status: "pending"
        }
      });

      return res.json({
        success: true,
        message: "آگهی برای بررسی مدیر ارسال شد.",
        id: row.$id
      });
    }

    // تأیید یا رد آگهی توسط مدیر اصلی
    if (action === "approve" || action === "reject") {
      if (!adminId || user.$id !== adminId) {
        return res.json({
          success: false,
          message: "فقط مدیر اصلی اجازه این کار را دارد."
        });
      }

      const rowId = req.bodyJson?.rowId;

      if (!rowId) {
        return res.json({
          success: false,
          message: "شناسه آگهی ارسال نشده است."
        });
      }

      await db.updateRow({
        databaseId,
        tableId,
        rowId,
        data: {
          status: action === "approve" ? "approved" : "rejected"
        }
      });

      return res.json({
        success: true,
        message: action === "approve"
          ? "آگهی تأیید شد."
          : "آگهی رد شد."
      });
    }

    return res.json({
      success: false,
      message: "درخواست نامعتبر است."
    });

  } catch (e) {
    error(e.message);

    return res.json({
      success: false,
      message: "خطای سرور؛ تنظیمات و ساختار جدول را بررسی کنید."
    });
  }
};
