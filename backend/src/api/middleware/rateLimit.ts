import rateLimit from 'express-rate-limit'

/** Limite geral por IP para toda a API. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas requisições. Tente novamente em alguns minutos.' },
})

/** Limite estrito para endpoints de IA (custo Groq / abuso). */
export const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Limite de uso da IA atingido. Aguarde um minuto.' },
})
