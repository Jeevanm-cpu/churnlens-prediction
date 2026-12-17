import { motion } from 'framer-motion'
import { AlertTriangle, Database, FlaskConical, Layers, Rocket, Scale, Target, Wand2 } from 'lucide-react'
import PageTransition from '../components/PageTransition'
import PageHeader from '../components/PageHeader'
import { Item, Stagger } from '../components/Motion'
import { Notice } from '../components/Badges'
import { useAsync } from '../hooks/useAsync'
import { api } from '../services/api'

function Block({ icon: Icon, title, children }) {
  return (
    <Item>
      <section className="panel h-full p-6">
        <h2 className="flex items-center gap-2.5 text-lg font-semibold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-electric/12 text-cyan"><Icon size={18} /></span>{title}</h2>
        <div className="mt-3 space-y-2.5 text-[15px] leading-relaxed text-fg-soft">{children}</div>
      </section>
    </Item>
  )
}
const Li = ({ children }) => <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-electric" /><span>{children}</span></li>

function Architecture({ layers }) {
  const items = [{ label: 'Input', detail: '45 features' }, ...(layers || []).filter((l) => l.type !== 'InputLayer').map((l) => ({
    label: l.type === 'Dense' ? `Dense ${l.units}` : l.type === 'BatchNormalization' ? 'Batch norm' : `Dropout ${l.rate}`,
    detail: l.type === 'Dense' ? l.activation : l.type === 'BatchNormalization' ? 'normalise' : 'regularise', accent: l.type === 'Dense' && l.activation === 'sigmoid',
  }))]
  return (
    <ol className="flex flex-wrap items-stretch gap-2" aria-label="Network layers">
      {items.map((it, i) => (
        <motion.li key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.07 }}
          className={`rounded-xl border px-3.5 py-2.5 text-center ${it.accent ? 'border-electric bg-electric/15' : 'border-ink-700 bg-ink-900/60'}`}>
          <div className="text-sm font-semibold text-fg">{it.label}</div><div className="text-xs text-fg-mute">{it.detail}</div>
        </motion.li>
      ))}
    </ol>
  )
}

export default function About() {
  const { data } = useAsync((s) => api.modelInfo(s), [])
  return (
    <PageTransition>
      <PageHeader title="About this project" description="A deep neural network that predicts which telecom customers are likely to leave, wrapped in a full-stack application." />
      <Stagger className="grid gap-5 lg:grid-cols-2">
        <Item className="lg:col-span-2"><Notice tone="warn"><b>No complaints data.</b> The IBM Telco Customer Churn dataset has no customer-complaints field. Complaints were not used to train the model and are not part of any prediction. Everything here uses the 19 features the dataset does contain.</Notice></Item>

        <Block icon={Target} title="Problem statement">
          <p>A telecom company wants to find customers who may cancel, so it can act before they leave. This is a binary classification task: Churn or Non-churn, predicted from service usage, billing and customer information, then ranked into Low, Medium and High risk for action.</p>
        </Block>
        <Block icon={Database} title="Dataset">
          <ul className="space-y-2"><Li>IBM Telco Customer Churn: 7,043 customers, 21 columns.</Li><Li>Target is Churn (Yes = 1, No = 0). 1,869 customers churned (26.5%).</Li><Li>19 input features cover demographics, account, services and billing. customerID is dropped.</Li><Li>11 blank TotalCharges values were converted to numbers and filled with 0.0. No duplicate records.</Li></ul>
        </Block>

        <Block icon={Wand2} title="Data preprocessing">
          <ul className="space-y-2"><Li>StandardScaler on SeniorCitizen, tenure, MonthlyCharges and TotalCharges.</Li><Li>OneHotEncoder (unknown categories ignored) on the 15 categorical features.</Li><Li>Result: 45 encoded input dimensions.</Li><Li>Stratified split 70/15/15: 4,930 train, 1,056 validation, 1,057 test. The app loads the preprocessor exactly as it was fitted and never refits it.</Li></ul>
        </Block>
        <Block icon={Layers} title="DNN architecture">
          <Architecture layers={data?.architecture} />
          <p className="pt-1">{data?.parameters ? `${data.parameters.toLocaleString()} weights in the saved network.` : null} Layers shown are read from the loaded model file.</p>
        </Block>

        <Block icon={FlaskConical} title="Model training">
          <ul className="space-y-2"><Li>Adam optimiser, learning rate 0.001, binary cross-entropy loss.</Li><Li>Batch size 32, up to 100 epochs, early stopping on validation loss with the best weights restored.</Li><Li>The sigmoid output is the churn probability. Churn is predicted at 0.5 or above.</Li></ul>
        </Block>
        <Block icon={Scale} title="Class imbalance handling">
          <p>About 73% of customers stay, so the first network under-detected churners (recall 51.25%). The improved model adds balanced class weights during training, which penalise a missed churner more heavily.</p>
          <p>Recall rose to 75.09% and F1 to 62.43%. Accuracy dropped from 79.75% to 75.97% and precision from 65.16% to 53.42%. The app uses the improved model.</p>
        </Block>

        <Block icon={Target} title="Evaluation metrics">
          <ul className="space-y-2"><Li>Accuracy: share of all customers classified correctly.</Li><Li>Precision: of customers flagged as churn, how many really left.</Li><Li>Recall: of customers who really left, how many were flagged.</Li><Li>F1-score: the balance of precision and recall.</Li><Li>Test confusion matrix: 592 true negatives, 184 false positives, 70 false negatives, 211 true positives.</Li></ul>
          <p>Risk bands (Low under 30%, Medium 30 to under 60%, High 60% and above) are display thresholds on the probability. They are not extra trained classes.</p>
        </Block>
        <Block icon={AlertTriangle} title="Limitations">
          <ul className="space-y-2"><Li>No complaints field, and no call-centre, network-quality or competitor data.</Li><Li>One public dataset of 7,043 customers. Results may not carry over to another operator or period.</Li><Li>Class weighting inflates probabilities, so treat them as a risk ranking rather than calibrated odds. About half of flagged customers are false alarms.</Li><Li>What-if scenarios re-run the model with one changed input. They show what the model learned, not proven cause and effect.</Li><Li>Overview counts on "All customers" include the rows the model trained on. Use the held-out test filter for unbiased numbers.</Li></ul>
        </Block>

        <Item className="lg:col-span-2">
          <section className="panel p-6">
            <h2 className="flex items-center gap-2.5 text-lg font-semibold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-violet/15 text-violet"><Rocket size={18} /></span>Future enhancements</h2>
            <ul className="mt-3 grid gap-2.5 text-[15px] text-fg-soft sm:grid-cols-2">
              <Li>Calibrate probabilities (Platt scaling or isotonic) and tune the threshold to retention cost.</Li><Li>Compare against gradient boosting and logistic regression baselines.</Li>
              <Li>Add SHAP explanations for per-customer drivers.</Li><Li>Batch scoring from CSV upload.</Li><Li>Include complaint and support-ticket data when a source exists.</Li><Li>Track drift and retrain on a schedule with model versioning.</Li>
            </ul>
          </section>
        </Item>
      </Stagger>
    </PageTransition>
  )
}
