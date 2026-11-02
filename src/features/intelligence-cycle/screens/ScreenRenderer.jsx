import {
  ApproachScreen,
  ChallengesScreen,
  ComponentsScreen,
  ContentScreen,
  DefinitionsScreen,
  DidYouKnowScreen,
  DikwScreen,
  EmptyScreen,
  LearnScreen,
  MachineScreen,
  MethodScreen,
  ReasonsScreen,
  SourceTypeScreen,
  StatementScreen,
  SummaryScreen,
  TableScreen,
  TopicsScreen,
} from './TextScreens'
import { VideoScreen } from './MediaScreens'
import { ChoiceScreen, ClassifyScreen, NotesQuizScreen, StepsQuizScreen, TrueFalseScreen } from './QuizScreens'
import { SentenceFillScreen, WordFillScreen } from './FillScreens'
import PassageScreen from './PassageScreen'
import RevealScreen from './RevealScreen'
import IntelligenceCycleSimulator from '../simulator/IntelligenceCycleSimulator'

/* סוג המסך שבנתונים ← הרכיב שמציג אותו */
const BY_KIND = {
  content: ContentScreen,
  topics: TopicsScreen,
  learn: LearnScreen,
  statement: StatementScreen,
  didYouKnow: DidYouKnowScreen,
  challenges: ChallengesScreen,
  machine: MachineScreen,
  sourceType: SourceTypeScreen,
  method: MethodScreen,
  components: ComponentsScreen,
  dikw: DikwScreen,
  reasons: ReasonsScreen,
  approach: ApproachScreen,
  table: TableScreen,
  definitions: DefinitionsScreen,
  summary: SummaryScreen,
  empty: EmptyScreen,
  video: VideoScreen,
  choice: ChoiceScreen,
  reflect: ChoiceScreen,
  notesQuiz: NotesQuizScreen,
  quizSteps: StepsQuizScreen,
  exam: StepsQuizScreen,
  trueFalse: TrueFalseScreen,
  classify: ClassifyScreen,
  wordFill: WordFillScreen,
  sentenceFill: SentenceFillScreen,
  passage: PassageScreen,
  reveal: RevealScreen,
  simulator: IntelligenceCycleSimulator,
}

export default function ScreenRenderer({ screen }) {
  const Component = BY_KIND[screen.kind]
  if (!Component) throw new Error(`מסך מסוג לא מוכר: ${screen.kind} (${screen.id})`)
  return <Component screen={screen} />
}
