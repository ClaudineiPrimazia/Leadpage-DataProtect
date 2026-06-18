const EMAIL_TO = "primazia@primazia.srv.br";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(),
      "Content-Type": "application/json; charset=utf-8"
    }
  });
}

function sanitize(value) {
  return String(value || "").trim();
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders()
      });
    }

    if (request.method !== "POST") {
      return jsonResponse({ message: "Método não permitido." }, 405);
    }

    let data;

    try {
      data = await request.json();
    } catch (error) {
      return jsonResponse({ message: "Dados inválidos." }, 400);
    }

    const nome = sanitize(data.nome);
    const empresa = sanitize(data.empresa);
    const email = sanitize(data.email);
    const telefone = sanitize(data.telefone);
    const mensagem = sanitize(data.mensagem);

    if (!nome || !empresa || !email) {
      return jsonResponse({ message: "Informe nome, empresa e e-mail." }, 400);
    }

    if (!isValidEmail(email)) {
      return jsonResponse({ message: "Informe um e-mail válido." }, 400);
    }

    if (!env.RESEND_API_KEY) {
      return jsonResponse({ message: "Serviço de envio não configurado." }, 500);
    }

    const fromEmail = env.FROM_EMAIL || "DataProtect <contato@dataprotect.app.br>";
    const subject = `Solicitação de demonstração DataProtect - ${empresa}`;
    const text = [
      "Nova solicitação de demonstração do DataProtect.",
      "",
      `Nome: ${nome}`,
      `Empresa: ${empresa}`,
      `E-mail: ${email}`,
      `Telefone: ${telefone || "Não informado"}`,
      "",
      "Mensagem:",
      mensagem || "Não informado"
    ].join("\n");

    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [EMAIL_TO],
        reply_to: email,
        subject,
        text
      })
    });

    if (!resendResponse.ok) {
      return jsonResponse({ message: "Falha ao enviar a solicitação." }, 502);
    }

    return jsonResponse({ message: "Solicitação enviada com sucesso." });
  }
};
