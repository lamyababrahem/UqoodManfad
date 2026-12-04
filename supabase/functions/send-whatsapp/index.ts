// عقود منفذ: إرسال إشعارات واتساب من صندوق notification_outbox
// الأسرار تُضبط في Supabase (Edge Functions → Secrets) ولا تدخل المستودع:
//   WA_TOKEN       رمز Meta الدائم
//   WA_PHONE_ID    Phone number ID
//   WEBHOOK_SECRET كلمة سر طويلة تضعينها أيضًا في ترويسة الـWebhook: x-webhook-secret
// SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY يوفّرهما Supabase تلقائيًا للدالة.
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const TOKEN = Deno.env.get("WA_TOKEN")!, PID = Deno.env.get("WA_PHONE_ID")!, SECRET = Deno.env.get("WEBHOOK_SECRET")!;

Deno.serve(async (req) => {
  if (!SECRET || req.headers.get("x-webhook-secret") !== SECRET) return new Response("forbidden", { status: 403 });
  const { data: rows, error } = await sb.from("notification_outbox").select("*")
    .eq("status", "pending").lt("attempts", 3).order("created_at").limit(20);
  if (error) return new Response(error.message, { status: 500 });
  let sent = 0, failed = 0;
  for (const r of rows ?? []) {
    const res = await fetch(`https://graph.facebook.com/v21.0/${PID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp", to: r.to_phone, type: "template",
        template: {
          name: r.template, language: { code: "ar" },
          components: [{ type: "body", parameters: (r.params as string[]).map((t) => ({ type: "text", text: String(t) })) }],
        },
      }),
    });
    if (res.ok) {
      sent++;
      await sb.from("notification_outbox").update({ status: "sent", sent_at: new Date().toISOString(), attempts: r.attempts + 1 }).eq("id", r.id);
    } else {
      failed++;
      const err = (await res.text()).slice(0, 500), n = r.attempts + 1;
      await sb.from("notification_outbox").update({ status: n >= 3 ? "failed" : "pending", attempts: n, error: err }).eq("id", r.id);
    }
  }
  return new Response(JSON.stringify({ sent, failed }), { headers: { "Content-Type": "application/json" } });
});
