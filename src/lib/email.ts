import nodemailer from "nodemailer";

// os links vão para o cliente: sempre o endereço publicado, mesmo enviando do computador
const SITE = "https://sixlabs3d-sistema.vercel.app";

const escapar = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Corpo do e-mail: texto puro e HTML, com o botão do orçamento e a imagem que avisa a abertura */
export function corpoEmail({ id, texto, comOrcamento }: { id: string; texto: string; comOrcamento: boolean }) {
  const link = `${SITE}/email/${id}`;
  const rodape = "SixLabs3D · Impressão 3D · WhatsApp (98) 98771-0974";
  return {
    text: [texto, comOrcamento && `Ver orçamento: ${link}`, rodape].filter(Boolean).join("\n\n"),
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#434343;max-width:560px">
<p style="margin:0 0 20px">${escapar(texto).replace(/\r?\n/g, "<br>")}</p>
${comOrcamento ? `<p style="margin:0 0 24px"><a href="${link}" style="display:inline-block;background:#7137C8;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:6px">Ver orçamento</a></p>` : ""}
<p style="margin:0;padding-top:12px;border-top:1px solid #dddddd;font-size:12px;color:#777777">${rodape}</p>
<img src="${link}/aberto.png" width="1" height="1" alt="">
</div>`,
  };
}

/** Envia pelo Gmail da empresa; devolve a mensagem de erro, ou null se deu certo */
export async function enviarPeloGmail(m: { para: string; assunto: string; text: string; html: string; anexo?: { filename: string; content: Buffer } }) {
  const { GMAIL_USUARIO: user, GMAIL_SENHA_APP: pass } = process.env;
  if (!user || !pass) return "O envio de e-mail ainda não foi configurado.";
  try {
    await nodemailer
      .createTransport({ service: "gmail", auth: { user, pass: pass.replace(/\s/g, "") }, connectionTimeout: 10000, socketTimeout: 20000 })
      .sendMail({ from: { name: "SixLabs3D", address: user }, to: m.para, subject: m.assunto, text: m.text, html: m.html, attachments: m.anexo ? [m.anexo] : [] });
    return null;
  } catch (e) {
    const codigo = (e as { code?: string }).code;
    console.error("e-mail não enviado:", codigo);
    if (codigo === "EAUTH") return "O Gmail recusou a senha de app. Confira a configuração.";
    return "Não foi possível enviar. Confira o endereço e tente de novo.";
  }
}
