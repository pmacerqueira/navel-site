/**
 * Campanhas com página própria em /campanhas/<slug>.
 * Os artigos e preços de cada campanha vêm de JSON gerado pelas ferramentas
 * de campanhas (ex.: Tools/campanhas/aeg/natal-2026/site_export.py).
 *
 * `published: false` mantém a campanha fora do site (aguarda aprovação).
 * Antes de `validFrom` a campanha não aparece; depois de `validUntil` a página
 * mostra «campanha terminada» e a faixa, o cartão na Home e o slide do
 * carrossel desaparecem sozinhos. A primeira campanha activa da lista é a da faixa.
 */
import aegNatal from './campanhas/aeg-natal.json'

export const CAMPANHAS = [
  {
    slug: 'red-week-2026',
    published: true,
    validFrom: '2026-11-23',
    validUntil: '2026-11-27',
    marca: 'Milwaukee',
    titulo: 'RED WEEK 2026 Milwaukee',
    prazo: 'De 23 a 27 de novembro de 2026',
    lead: 'Este ano, a sexta-feira não é preta. É vermelha. Durante toda a semana, a Milwaukee está em destaque — ferramentas M12 e M18, PACKOUT, acessórios e EPI. Visite-nos para conhecer as condições especiais.',
    faixa: 'RED WEEK 2026 Milwaukee, de 23 a 27/11 — visite-nos para conhecer as condições especiais',
    faixaCta: 'Saber mais',
    capa: '/images/campanhas/red-week-2026/capa.jpg',
    capaWebp: '/images/campanhas/red-week-2026/capa.webp',
    assunto: 'RED WEEK 2026 Milwaukee',
    grupos: [],
    restantes: 0,
    maisTexto: 'Estamos abertos de segunda a sexta, das 08h às 12h e das 13h às 17h. Tem dúvidas sobre um artigo? Envie-nos uma mensagem e esclarecemos.',
    termos: 'Condições válidas de 23 a 27 de novembro de 2026, nas lojas NAVEL de Pico d\u2019Água Park e Ponta Delgada, limitadas ao stock existente.',
  },
  {
    slug: 'aeg-natal',
    published: true,
    validUntil: '2026-12-31',
    marca: 'AEG',
    titulo: 'Especial Natal AEG',
    prazo: 'Até 31 de dezembro de 2026',
    lead: 'Preços de campanha em ferramentas AEG para a obra e a oficina: martelos, berbequins, rebarbadoras, baterias e kits 18V. Preços com IVA incluído (Açores).',
    oferta: 'Rebarbadora WS8-125S oferecida na compra de qualquer martelo SDS-Max',
    faixa: 'Especial Natal AEG — rebarbadora oferecida com os martelos SDS-Max, até 31/12',
    capa: '/images/campanhas/aeg-natal/capa.jpg',
    capaWebp: '/images/campanhas/aeg-natal/capa.webp',
    assunto: 'Especial Natal AEG',
    ...aegNatal,
  },
]

function endOfDay(date) {
  return new Date(`${date}T23:59:59`)
}

export function isCampaignActive(c, now = new Date()) {
  return (
    c.published &&
    (!c.validFrom || now >= new Date(`${c.validFrom}T00:00:00`)) &&
    (!c.validUntil || now <= endOfDay(c.validUntil))
  )
}

export function isCampaignUpcoming(c, now = new Date()) {
  return c.published && !!c.validFrom && now < new Date(`${c.validFrom}T00:00:00`)
}

export function activeCampaigns(now = new Date()) {
  return CAMPANHAS.filter((c) => isCampaignActive(c, now))
}

export function getCampaign(slug) {
  return CAMPANHAS.find((c) => c.slug === slug && c.published) || null
}
