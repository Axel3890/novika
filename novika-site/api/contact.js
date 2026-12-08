'use strict';
const DESTINATION = 'hola@novika.com.ar';
const MAX_BYTES = 16 * 1024;
const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_{}|~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
const allowedServices = new Set(['Un sitio web','Una tienda online','Software a medida','Diseño de producto','Mejorar algo existente','Todavía lo estoy explorando']);

async function deliver(message) {
  const { SMTP_HOST, SMTP_PORT = '465', SMTP_USER, SMTP_PASS } = process.env;
  const port = Number(SMTP_PORT);
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || ![465, 587].includes(port)) throw new Error('SMTP no configurado');
  const transport = require('nodemailer').createTransport({
    host: SMTP_HOST, port, secure: port === 465, requireTLS: port === 587,
    auth: {user: SMTP_USER, pass: SMTP_PASS}, connectionTimeout: 6000,
    greetingTimeout: 6000, socketTimeout: 10000, disableFileAccess: true, disableUrlAccess: true
  });
  const result = await transport.sendMail({...message, from: {name:'Novika Web', address:SMTP_USER}});
  if (!result.accepted?.some(address => address.toLowerCase() === DESTINATION)) throw new Error('SMTP no aceptó el destinatario');
}
function httpError(status) { return Object.assign(new Error('Solicitud inválida'), {status}); }
async function readJson(req) {
  if (Number(req.headers['content-length']) > MAX_BYTES) throw httpError(413);
  if (req.body !== undefined) {
    const text = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(text) > MAX_BYTES) throw httpError(413);
    return JSON.parse(text);
  }
  const chunks = [];
  let count = 0;
  for await (const chunk of req) {
    count += chunk.length;
    if (count > MAX_BYTES) throw httpError(413);
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
function createHandler({ send = deliver, allowedOrigins, now = Date.now } = {}) {
  const attempted = new Map();
  const windowMs = 600000;
  return async function contact(req,res) {
    const reply = (status,body) => {
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(JSON.stringify(body));
    };
    if (req.method !== 'POST') {res.setHeader('Allow','POST');return reply(405,{ok:false});}
    const origins = allowedOrigins ?? ['https://novika.com.ar','https://www.novika.com.ar',
      ...(process.env.VERCEL_URL ? ['https://'+process.env.VERCEL_URL] : []),
      ...(process.env.CONTACT_ORIGINS || '').split(',').map(s=>s.trim()).filter(Boolean)];
    if (!origins.includes(req.headers.origin)) return reply(403,{ok:false});
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return reply(415,{ok:false});
    let body;
    try {body = await readJson(req);} catch(err) {return reply(err.status ?? 400,{ok:false});}
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400,{ok:false});
    const clean = key => typeof body[key] === 'string' ? body[key].trim() : '';
    if (clean('website')) return reply(400,{ok:false});
    const name=clean('name'), email=clean('email'), service=clean('service'), message=clean('message');
    if (!name || name.length > 100 || email.length > 160 || !EMAIL.test(email) ||
        !allowedServices.has(service) || !message || message.length > 3000) return reply(400,{ok:false});
    const clock=now();
    for (const [key, entry] of attempted) if (clock >= entry.expires) attempted.delete(key);
    const address=process.env.VERCEL ? (req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress) : req.socket?.remoteAddress;
    const ip=String(address || 'unknown').split(',')[0].trim().slice(0,64);
    const entry=attempted.get(ip) || {count:0,expires:clock+windowMs};
    if (entry.count >= 5 || (!attempted.has(ip) && attempted.size >= 2048)) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((entry.expires-clock)/1000))));
      return reply(429,{ok:false});
    }
    entry.count++;
    attempted.set(ip,entry);
    try {
      await send({to:DESTINATION,replyTo:email,subject:'Nueva consulta desde Novika',
        text:['Nombre: '+name,'Email: '+email,'Servicio: '+service,'','Consulta:',message].join('\n')});
      return reply(200,{ok:true});
    } catch {
      return reply(503,{ok:false});
    }
  };
}
module.exports=createHandler();
module.exports.createHandler=createHandler;
