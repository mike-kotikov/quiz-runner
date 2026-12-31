import './RoundIntroStage.css'

type RoundIntroStageProps = {
  title: string
  name?: string
}

export function RoundIntroStage({ title, name }: RoundIntroStageProps) {
  return (
    <section className="round-intro">
      <div className="round-intro-body">
        <h1 className="round-intro-title">{title}</h1>
        {name ? <p className="round-intro-name">{name}</p> : null}
      </div>
    </section>
  )
}
