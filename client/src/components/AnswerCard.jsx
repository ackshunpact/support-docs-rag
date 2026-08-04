import "./AnswerCard.css";

export default function AnswerCard({ answer }) {
  return (
    <div className="answer-card">
      <p className="eyebrow">Answer</p>
      <p className="answer-text">{answer}</p>
    </div>
  );
}
