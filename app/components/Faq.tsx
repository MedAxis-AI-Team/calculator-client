import { Accordion } from 'radix-ui'
import './Faq.css'

interface Props {
  items: { question: string; answer: React.ReactNode }[]
}

export default function Faq({ items }: Props) {
  return (
    <section className="faq">
      <h2 className="faq__title">Common questions</h2>
      <Accordion.Root type="single" collapsible>
        {items.map(({ question, answer }) => (
          <Accordion.Item key={question} value={question} className="faq__item">
            <Accordion.Header>
              <Accordion.Trigger className="faq__question">{question}</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content className="collapsible__content">
              <div className="faq__answer">{answer}</div>
            </Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </section>
  )
}
