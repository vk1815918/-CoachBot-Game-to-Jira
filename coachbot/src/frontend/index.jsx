import ForgeUI, {
  render,
  IssuePanel,
  Heading,
  Text,
  Table,
  Head,
  Row,
  Cell,
  Button,
  useState,
  useProductContext,
  SectionMessage,
} from "@forge/ui";
import { requestJira } from "@forge/api";

// Fake "live analytics" events from a basketball game
const events = [
  {
    time: "Q1 10:21",
    tag: "blowby",
    desc: "Guard beaten off the dribble on right wing, straight line drive.",
  },
  {
    time: "Q2 05:32",
    tag: "no_boxout",
    desc: "No box-out on free throw, gave up easy putback.",
  },
  {
    time: "Q3 01:11",
    tag: "late_closeout",
    desc: "Late closeout to corner shooter, uncontested three.",
  },
];

// "AI" mapping from events -> training drills (rule-based for now)
function mapEventToDrill(event) {
  switch (event.tag) {
    case "blowby":
      return {
        summary: "Perimeter defense & lateral quickness drill",
        description: `Got beat off the dribble at ${event.time}.\n\nFocus: lateral slide work, 1v1 containment, and staying in stance.\n\nPlay note: ${event.desc}`,
      };
    case "no_boxout":
      return {
        summary: "Rebounding and box-out fundamentals",
        description: `Missed box-out at ${event.time}.\n\nFocus: make contact first, seal, and secure with two hands.\n\nPlay note: ${event.desc}`,
      };
    case "late_closeout":
      return {
        summary: "Closeout and contest drill",
        description: `Late closeout at ${event.time} leading to open three.\n\nFocus: controlled closeouts, high hands, and no fly-bys.\n\nPlay note: ${event.desc}`,
      };
    default:
      return {
        summary: "Film review task",
        description: `Generic breakdown at ${event.time}.\n\nFocus: review clip and design a targeted drill.\n\nPlay note: ${event.desc}`,
      };
  }
}

const App = () => {
  const { platformContext } = useProductContext();
  const issue = platformContext.issue;
  const [status, setStatus] = useState("idle");

  const onGenerateTickets = async () => {
    setStatus("creating");
    let created = 0;

    for (const ev of events) {
      const drill = mapEventToDrill(ev);

      const projectKey = issue.key.split("-")[0];

      const payload = {
        fields: {
          project: { key: projectKey },
          issuetype: { name: "Task" },
          summary: `🏀 ${drill.summary} (${ev.time})`,
          description: drill.description,
        },
      };

      const res = await requestJira("/rest/api/3/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 201 || res.status === 200) {
        created++;
      } else {
        console.log("Issue creation failed", await res.text());
      }
    }

    setStatus(`created-${created}`);
  };

  return (
    <IssuePanel>
      <Heading size="large">🏀 CoachBot: Game to Jira</Heading>
      <Text>
        Turn live game breakdowns into actionable Jira coaching tasks so your
        team can train like a pro.
      </Text>

      <Heading size="medium">Key breakdowns from last game</Heading>
      <Table>
        <Head>
          <Cell>Time</Cell>
          <Cell>Tag</Cell>
          <Cell>Description</Cell>
        </Head>
        {events.map((ev) => (
          <Row>
            <Cell>{ev.time}</Cell>
            <Cell>{ev.tag}</Cell>
            <Cell>{ev.desc}</Cell>
          </Row>
        ))}
      </Table>

      <Button
        text={
          status === "creating"
            ? "Generating coaching tickets..."
            : "Generate coaching tickets"
        }
        onClick={onGenerateTickets}
      />

      {status.startsWith("created-") && (
        <SectionMessage title="CoachBot finished">
          <Text>{status.split("-")[1]} Jira tickets created from this game.</Text>
        </SectionMessage>
      )}
    </IssuePanel>
  );
};

export const run = render(<App />);
