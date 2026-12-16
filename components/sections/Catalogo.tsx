import SectionLabel from '../ui/SectionLabel'
import CatalogoClient from './CatalogoClient'
 
export default function Catalogo() {
  return (
    <section id="catalogo" className="secao-tela" style={{ background: 'var(--surface)' }}>
      <div style={{ maxWidth: 1300, margin: '0 auto', padding: 'clamp(40px, 6vw, 72px) clamp(16px, 4vw, 48px)' }}>
        <SectionLabel text="Catálogo" num="// 02" />
        <CatalogoClient />
      </div>
    </section>
  )
}