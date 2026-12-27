import { useSite } from '../App'

// שתי התוכניות, כמו במסך המנוי באפליקציה. המחירים מהשרת.
export default function Plans({ chosen, onChoose }) {
  const { plans } = useSite().config
  const saving = Math.round((1 - plans.annual.price / (plans.monthly.price * 12)) * 100)
  return (
    <div className="plans" role="radiogroup" aria-label="בחירת מנוי">
      {['annual', 'monthly'].map((key) => (
        <button key={key} type="button" role="radio" aria-checked={chosen === key} onClick={() => onChoose(key)}>
          <span>{plans[key].title}{key === 'annual' && saving > 0 && <em>חיסכון {saving}%</em>}</span>
          <b><bdi>₪{plans[key].price}</bdi> <small>{plans[key].per}</small></b>
        </button>
      ))}
    </div>
  )
}
