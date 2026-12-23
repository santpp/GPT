/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo Idioma de la entrada. Fuente de public_html/assets/agora-app.js: se une con tools/unir-app.py. */
/* 2.50.16 · Idea del colega. Solo traduce la pantalla de entrada (y sus pasos: código, clave olvidada e invitación); dentro, Ágora sigue en español.
   El HTML se escribe siempre en español de Venezuela y aquí se cambian los textos ya puestos, así no hay que tocar cada paso.
   Lo que no esté en la lista se queda en español. */
const IDIOMAS = [['es-VE', 'Español (Venezuela)'], ['es-419', 'Español (Latinoamérica)'], ['es-ES', 'Español (España)'], ['en', 'English'], ['pt-BR', 'Português (Brasil)']];
/* Español → [inglés, portugués]. Los números se escriben como # y vuelven a su sitio. */
const IDIOMA_TX = {
  'Hola de nuevo': ['Welcome back', 'Olá de novo'],
  'Inicia sesión para entrar a tu espacio de trabajo.': ['Sign in to open your workspace.', 'Entre para abrir o seu espaço de trabalho.'],
  'Usuario o correo': ['Email or username', 'E-mail ou usuário'], 'Clave': ['Password', 'Senha'], 'Mostrar clave': ['Show password', 'Mostrar senha'], 'Ocultar clave': ['Hide password', 'Ocultar senha'],
  'Recuérdame (# días)': ['Remember me (# days)', 'Lembrar de mim (# dias)'], '¿Olvidaste tu clave?': ['Forgot your password?', 'Esqueceu a senha?'],
  'Continuar': ['Continue', 'Continuar'], 'Entrar': ['Sign in', 'Entrar'], 'Entrando…': ['Signing in…', 'Entrando…'], 'o continúa con': ['or continue with', 'ou continue com'],
  'El acceso con Google todavía no está activado. Entra con tu correo y tu clave.': ['Google sign-in is not active yet. Use your email and password.', 'O acesso com o Google ainda não está ativado. Entre com seu e-mail e senha.'],
  'Este equipo o navegador no tiene huella, rostro ni PIN para entrar. Usa tu clave.': ['This device or browser has no fingerprint, face or PIN sign-in. Use your password.', 'Este aparelho ou navegador não tem impressão digital, rosto ou PIN. Use sua senha.'],
  'Entra esta vez con tu clave y te ofreceremos activarlo. La próxima vez entrarás desde aquí.': ['Sign in with your password this time and we will offer to turn it on. Next time you can sign in from here.', 'Desta vez entre com sua senha e ofereceremos a ativação. Na próxima você entra por aqui.'],
  'Acceso biométrico': ['Biometrics', 'Biometria'], 'Esperando a Google…': ['Waiting for Google…', 'Aguardando o Google…'], 'Esperando la verificación…': ['Waiting for verification…', 'Aguardando a verificação…'],
  'Al continuar, confirmas que entiendes y aceptas los': ['By continuing, you confirm that you understand and accept the', 'Ao continuar, você confirma que entende e aceita os'],
  'Términos y condiciones': ['Terms and conditions', 'Termos e condições'], 'y la': ['and the', 'e a'], 'Política de privacidad': ['Privacy policy', 'Política de privacidade'],
  'Reembolsos': ['Refunds', 'Reembolsos'], 'Contacto': ['Contact', 'Contato'], '© # Agora Digital. Todos los derechos reservados.': ['© # Agora Digital. All rights reserved.', '© # Agora Digital. Todos os direitos reservados.'],
  'Idioma': ['Language', 'Idioma'], 'Dentro, Ágora sigue en español.': ['Inside, Ágora is in Spanish.', 'Por dentro, o Ágora continua em espanhol.'],
  'Escribe tu usuario o correo y tu clave.': ['Enter your email or username and your password.', 'Digite seu e-mail ou usuário e sua senha.'],
  'Correo o contraseña incorrectos.': ['Incorrect email or password.', 'E-mail ou senha incorretos.'], 'Demasiados intentos. Intenta más tarde.': ['Too many attempts. Try again later.', 'Muitas tentativas. Tente mais tarde.'],
  'Revisa tu correo': ['Check your email', 'Confira seu e-mail'], 'Te enviamos un código de # dígitos a': ['We sent a #-digit code to', 'Enviamos um código de # dígitos para'], '. Caduca en # minutos.': ['. It expires in # minutes.', '. Expira em # minutos.'],
  'Código de # dígitos': ['#-digit code', 'Código de # dígitos'], 'Escribe los # dígitos del código.': ['Enter the # digits of the code.', 'Digite os # dígitos do código.'],
  'Reenviar código': ['Resend code', 'Reenviar código'], 'Reenviar código (# s)': ['Resend code (# s)', 'Reenviar código (# s)'], 'Te enviamos otro código.': ['We sent you another code.', 'Enviamos outro código.'], 'Volver': ['Back', 'Voltar'], 'Volver a iniciar sesión': ['Back to sign in', 'Voltar para entrar'],
  'Crea tu clave': ['Create your password', 'Crie sua senha'], 'Te invitaron a Ágora. Confirma tu correo y te enviamos un código para crear tu clave.': ['You were invited to Ágora. Confirm your email and we will send you a code to create your password.', 'Você foi convidado para o Ágora. Confirme seu e-mail e enviaremos um código para criar sua senha.'],
  'Escribe tu correo. Si tienes cuenta, te enviamos un código para elegir una clave nueva.': ['Enter your email. If you have an account, we will send you a code to choose a new password.', 'Digite seu e-mail. Se você tem conta, enviaremos um código para escolher uma senha nova.'],
  'Correo': ['Email', 'E-mail'], 'Enviar código': ['Send code', 'Enviar código'], 'Enviando…': ['Sending…', 'Enviando…'], 'Escribe tu correo completo.': ['Enter your full email address.', 'Digite seu e-mail completo.'],
  'Ahora no se pueden enviar códigos. Pide a quien administra tu empresa una clave temporal.': ['Codes cannot be sent right now. Ask your company administrator for a temporary password.', 'Não é possível enviar códigos agora. Peça uma senha temporária a quem administra sua empresa.'],
  'Pide a quien administra tu empresa que restablezca tu clave desde Usuarios y roles.': ['Ask your company administrator to reset your password.', 'Peça a quem administra sua empresa para redefinir sua senha.'],
  'Elige tu clave nueva': ['Choose your new password', 'Escolha sua senha nova'], 'Si': ['If', 'Se'], 'tiene cuenta, te llegó un código de # dígitos. Caduca en # minutos.': ['has an account, you received a #-digit code. It expires in # minutes.', 'tem conta, você recebeu um código de # dígitos. Expira em # minutos.'],
  'Clave nueva': ['New password', 'Senha nova'], 'Clave nueva (mínimo # caracteres)': ['New password (at least # characters)', 'Senha nova (mínimo # caracteres)'], 'Repite la clave': ['Repeat the password', 'Repita a senha'], 'Repite la clave nueva': ['Repeat the new password', 'Repita a senha nova'],
  'Crear clave': ['Create password', 'Criar senha'], 'Cambiar clave': ['Change password', 'Alterar senha'], 'Pedir otro código': ['Request another code', 'Pedir outro código'], 'Guardando…': ['Saving…', 'Salvando…'],
  'La clave nueva debe tener al menos # caracteres.': ['The new password must have at least # characters.', 'A senha nova deve ter pelo menos # caracteres.'], 'Las dos claves no coinciden.': ['The two passwords do not match.', 'As duas senhas não coincidem.'],
  'Listo. Ya puedes entrar con tu clave.': ['Done. You can now sign in with your password.', 'Pronto. Você já pode entrar com sua senha.'], 'Listo. Entra con tu clave nueva.': ['Done. Sign in with your new password.', 'Pronto. Entre com sua senha nova.'],
  /* Atenea */
  'Tócame para otro consejo': ['Tap me for another tip', 'Toque para outra dica'], 'Atenea. Tócala para otro consejo': ['Atenea. Tap for another tip', 'Atenea. Toque para outra dica'], 'Lo que Atenea te ayuda a llevar': ['What Atenea helps you manage', 'O que a Atenea ajuda você a cuidar'],
  'Ventas': ['Sales', 'Vendas'], 'Finanzas': ['Finance', 'Finanças'], 'Operaciones': ['Operations', 'Operações'], 'Marketing': ['Marketing', 'Marketing'], 'Ventas.': ['Sales.', 'Vendas.'], 'Finanzas.': ['Finance.', 'Finanças.'], 'Operaciones.': ['Operations.', 'Operações.'],
  '¡Buenos días! Soy Atenea.': ['Good morning! I am Atenea.', 'Bom dia! Sou a Atenea.'], '¡Buenas tardes! Soy Atenea.': ['Good afternoon! I am Atenea.', 'Boa tarde! Sou a Atenea.'], '¡Buenas noches! Soy Atenea.': ['Good evening! I am Atenea.', 'Boa noite! Sou a Atenea.'],
  'Tus datos están protegidos: clave cifrada, sesión segura y auditoría.': ['Your data is protected: encrypted password, secure session and audit log.', 'Seus dados estão protegidos: senha criptografada, sessão segura e auditoria.'],
  'Hola, soy Atenea.': ['Hi, I am Atenea.', 'Olá, sou a Atenea.'], 'Tus datos están protegidos: clave cifrada, sesión segura y registro de auditoría.': ['Your data is protected: encrypted password, secure session and audit log.', 'Seus dados estão protegidos: senha criptografada, sessão segura e registro de auditoria.'],
  '¿Equipo compartido?': ['Shared computer?', 'Computador compartilhado?'], 'Deja sin marcar «Recuérdame» y tu sesión se cierra al salir del navegador.': ['Leave “Remember me” unchecked and your session closes with the browser.', 'Deixe «Lembrar de mim» desmarcado e sua sessão termina ao fechar o navegador.'],
  'Dentro de la app': ['Inside the app', 'Dentro do app'], 'abre los módulos desde el botón Inicio de arriba (Menú en el teléfono); cada uno agrupa sus herramientas.': ['open the modules from the Inicio button at the top (Menú on your phone); each one groups its tools.', 'abra os módulos pelo botão Inicio no topo (Menú no celular); cada um reúne suas ferramentas.'],
  'Quien administra tu empresa la restablece desde Usuarios y roles.': ['Your company administrator can reset it.', 'Quem administra sua empresa pode redefini-la.'],
  'Con Google': ['With Google', 'Com o Google'], 'entras más rápido si tu correo ya está creado en Ágora.': ['you sign in faster if your email already exists in Ágora.', 'você entra mais rápido se seu e-mail já existe no Ágora.'],
  'Finanzas al día:': ['Finance up to date:', 'Finanças em dia:'], 'gastos, caja y cuentas por pagar en el mismo lugar que tus ventas.': ['expenses, cash and payables in the same place as your sales.', 'despesas, caixa e contas a pagar no mesmo lugar que suas vendas.'],
  'Tasa del día:': ['Today’s rate:', 'Taxa do dia:'], 'toca la tasa de la barra de arriba y usa la calculadora de dólares a bolívares.': ['tap the rate in the top bar to convert dollars to bolívares.', 'toque na taxa da barra superior para converter dólares em bolívares.'],
  'Ese es el espíritu de Ágora, y el mío.': ['That is the spirit of Ágora, and mine.', 'Esse é o espírito do Ágora, e o meu.'],
  'ventas registradas, oportunidades, productos y la bandeja de conversaciones en un solo lugar.': ['Recorded sales, opportunities, products and your conversations in one place.', 'Vendas registradas, oportunidades, produtos e conversas em um só lugar.'],
  'Facturación, gastos, caja, cuentas por pagar y rentabilidad, con la tasa del día.': ['Billing, expenses, cash, payables and profitability, with today’s rate.', 'Faturamento, despesas, caixa, contas a pagar e rentabilidade, com a taxa do dia.'],
  'Tareas, equipo, contratos y plan de acción con fecha y responsable, para que nada se quede pendiente.': ['Tasks, team, contracts and an action plan with dates and owners, so nothing is left behind.', 'Tarefas, equipe, contratos e plano de ação com data e responsável, para nada ficar pendente.'],
  'Embudo y publicidad, redes y anuncios: mira de dónde llegan tus clientes y cuánto cuesta cada uno.': ['Funnel, ads and social media: see where your customers come from and what each one costs.', 'Funil, anúncios e redes: veja de onde vêm seus clientes e quanto custa cada um.'],
};
let IDIOMA = (() => { try { const v = localStorage.getItem('agora.idioma'); return IDIOMAS.some(x => x[0] === v) ? v : 'es-VE'; } catch { return 'es-VE'; } })();
function idiomaTx(t) {
  if (IDIOMA === 'es-VE') return t;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(t), s = m[2].replace(/\s+/g, ' '); if (!s) return t;
  if (IDIOMA.startsWith('es')) { // Fuera de Venezuela, «clave» es «contraseña».
    const r = IDIOMA === 'es-ES' && s === '¿Olvidaste tu clave?' ? '¿Has olvidado tu contraseña?' : s.replace(/\bclave(s?)\b/g, 'contraseña$1').replace(/\bClave(s?)\b/g, 'Contraseña$1');
    return m[1] + r + m[3];
  }
  const col = IDIOMA === 'en' ? 0 : 1, ns = []; let x = IDIOMA_TX[s];
  if (!x) x = IDIOMA_TX[s.replace(/\d+/g, n => { ns.push(n); return '#'; })];
  return x ? m[1] + x[col].replace(/#/g, () => ns.shift() ?? '') + m[3] : t;
}
/** Traduce lo que hay en la entrada y lo que vaya apareciendo (errores, pasos, consejos). Cambiar de idioma no borra lo escrito. */
function idiomaEntrada(raiz) {
  const card = raiz.querySelector('.lg-legal'); if (!card) return;
  card.insertAdjacentHTML('afterend', `<div class="lg-idioma"><label><span>Idioma</span><select aria-label="Idioma" data-idioma>${IDIOMAS.map(([v, n]) => `<option value="${v}" lang="${v}"${v === IDIOMA ? ' selected' : ''}>${n}</option>`).join('')}</select></label><small hidden>Dentro, Ágora sigue en español.</small></div>`);
  const textos = new WeakMap(), atributos = new WeakMap(), FUERA = '[data-idioma], .lg-demo, .home-brand, svg';
  const texto = n => {
    if (n.parentElement?.closest(FUERA)) return; let o = textos.get(n);
    if (!o || o.puesto !== n.data) { o = {es: n.data}; textos.set(n, o); } // texto nuevo, escrito en español por la app
    o.puesto = idiomaTx(o.es); if (n.data !== o.puesto) n.data = o.puesto;
  };
  const attr = (e, a) => {
    if (!e.hasAttribute(a)) return; const v = e.getAttribute(a), t = atributos.get(e) || {}; let o = t[a];
    if (!o || o.puesto !== v) o = {es: v};
    o.puesto = idiomaTx(o.es); t[a] = o; atributos.set(e, t); if (v !== o.puesto) e.setAttribute(a, o.puesto);
  };
  const pasa = n => {
    if (n.nodeType === 3) return texto(n); if (n.nodeType !== 1 || (n.closest(FUERA) && !n.matches('[data-idioma]'))) return;
    for (const e of [n, ...n.querySelectorAll('[placeholder], [aria-label]')]) { attr(e, 'placeholder'); attr(e, 'aria-label'); }
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); while (w.nextNode()) texto(w.currentNode);
  };
  const todo = () => { raiz.lang = IDIOMA; raiz.querySelector('.lg-idioma small').hidden = IDIOMA.startsWith('es'); pasa(raiz); };
  new MutationObserver(l => { if (IDIOMA === 'es-VE') return; for (const m of l) { if (m.type === 'childList') m.addedNodes.forEach(pasa); else if (m.type === 'characterData') texto(m.target); else attr(m.target, m.attributeName); } })
    .observe(raiz.firstElementChild, {childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['placeholder', 'aria-label']});
  raiz.querySelector('[data-idioma]').onchange = e => { IDIOMA = e.target.value; try { localStorage.setItem('agora.idioma', IDIOMA); } catch { /* modo privado */ } todo(); };
  todo();
}
