export const PODCAST_HOSTS = [
  { id: 'byte', name: 'Byte', personality: 'Curious', color: '#ffd15e', rate: 1.02, pitch: 0.88 },
  { id: 'nova', name: 'Nova', personality: 'Analytical', color: '#cf9bff', rate: 0.95, pitch: 1.08 },
  { id: 'pip', name: 'Pip', personality: 'Pragmatic', color: '#8cedbd', rate: 1.05, pitch: 1.18 },
] as const;

const LISTENER_REPLIES = [
  {
    notes: [
      [/\b(test\w*|bug\w*|verify|review\w*|wrong|hallucinat\w*|trust)\b/i, 'That is where I would ask for evidence from the change itself. Pick one behavior the patch could break, write a check that would catch it, and run that check before merging.'],
      [/\b(prompt\w*|context|instruct\w*|explain\w*|ask\w*)\b/i, 'I would put that in the prompt as a concrete constraint. Give the assistant one example of the behavior you want and one example of what must stay the same.'],
      [/\b(privacy|secrets?|private|credentials?|sensitive|data)\b/i, 'Keep that sensitive material outside the prompt. A small, sanitized example that reproduces the behavior gives the assistant something useful to work with.'],
    ],
    fallback: 'For AI-assisted coding, I would turn that into one small change we can review. Name the behavior you want to improve, then check the result against an example before trusting the patch.',
  },
  {
    notes: [
      [/\b(log\w*|error\w*|trace\w*|reproduc\w*|observ\w*)\b/i, 'Start with one failing example. Use its timestamp or request ID to compare it with a successful example, then change one variable at a time.'],
      [/\b(rollback|roll back|deploy\w*|outage|downtime|production)\b/i, 'During an outage, restoring service comes first. If a rollback is safe, do that and then use a failing example to verify what actually broke.'],
    ],
    fallback: 'Under pressure, I would ask what one observation could narrow it down. Capture it first and use it to test the smallest change you can make.',
  },
  {
    notes: [
      [/\b(idea\w*|scope|feature\w*|time|weekend|finish\w*)\b/i, 'I would turn that idea into one task a real person can finish. Put everything else on a later list until someone completes that first task.'],
      [/\b(user\w*|feedback|demo|deploy\w*|market\w*|launch\w*)\b/i, 'Set up a working link and watch someone try it without coaching. Fix the first point where they get stuck before adding another feature.'],
    ],
    fallback: 'For a side project, I would test that with one real person this week. A small working version gives you a concrete decision about what to build next.',
  },
  {
    notes: [
      [/\b(issue\w*|project\w*|repository|repo\w*|start\w*|begin\w*)\b/i, 'Start with a project you already use and look for a problem you have encountered yourself. Check the contribution guide before offering to take it on.'],
      [/\b(review\w*|maintainer\w*|pull request\w*|pr|test\w*|document\w*)\b/i, 'Give the maintainer one change they can verify. Say what was confusing or broken, show the difference, and mention the check you ran.'],
    ],
    fallback: 'My first step would be to check the project’s contribution guide and recent discussions. That tells you where a small, verifiable improvement will help.',
  },
  {
    notes: [
      [/\b(proj\w*|decid\w*|case stud\w*|show\w*|employer\w*)\b/i, 'I would lead with the project that best shows a decision you made. Put the problem, your role, and the result on the same page so someone can scan it quickly.'],
      [/\b(demo\w*|link\w*|deploy\w*|github|design|layout)\b/i, 'Give the demo a clear link and try it in a private window. One working example earns more trust than a long list of links the visitor has to troubleshoot.'],
    ],
    fallback: 'I would frame that around a decision you can explain in two minutes. Show who the work helped, what tradeoff you made, and where someone can try the result.',
  },
] as const;

export function replyToPodcastGuest(topicIndex: number, comment: string): string {
  const topic = LISTENER_REPLIES[topicIndex];
  return topic.notes.find(([pattern]) => pattern.test(comment))?.[1] ?? topic.fallback;
}

export type PodcastHost = (typeof PODCAST_HOSTS)[number];

export const PODCAST_TOPICS = [
  {
    title: 'Coding with AI',
    turns: [
      'Let’s start with the moment an AI coding assistant gives you a patch that looks right. What makes you willing to merge it?',
      'I want to know what behavior the patch is supposed to preserve. If it changes a search field, for example, I would check empty searches and keyboard navigation before reviewing the implementation.',
      'Good point. I would give the assistant those constraints up front and ask for a small patch. Reviewing twenty lines against a clear goal is much easier than reviewing two hundred lines of plausible code.',
      'What happens when the assistant keeps proposing the same failed fix? I like asking it to explain what observation would prove its theory wrong. That usually gives me something concrete to test.',
      'And when the test disproves the theory, bring back the result. The useful loop is to make a prediction, run the check, and update the plan. That also helps you catch invented library methods.',
      'So our experiment for this week is simple. Give the assistant one small task, name the behavior that must hold, and verify the finished change the way a teammate would.',
    ],
  },
  {
    title: 'Debugging under pressure',
    turns: [
      'It is Friday afternoon and a new release breaks checkout for some customers. Where do you start when everyone wants a fix immediately?',
      'I would separate restoring service from explaining the bug. If we can safely roll back the newest change, that buys time to investigate without customers waiting on our theory.',
      'Once checkout is back, I want one failing example. A timestamp and a request identifier can connect a user report to the right logs without pulling in information we do not need.',
      'Suppose the example only fails for carts with a discount. That is useful, but it does not prove the discount is broken. I would change one detail at a time until the failure follows a specific condition.',
      'Exactly. When it follows that condition reliably, capture it as a test. Then make the smallest fix and check that the test fails against the broken version and passes against the corrected one.',
      'Before closing the incident, write down what would have caught it sooner. One clear alert or regression test is a better outcome than promising to be more careful next Friday.',
    ],
  },
  {
    title: 'Side projects that ship',
    turns: [
      'Lots of side projects make it to a perfect README and never reach a user. What would you put on the first release if you only had a weekend?',
      'One complete job for one kind of person. If I am building a reading tracker, the first user should be able to save a book and find it again. Everything else can wait.',
      'I would deploy that thin version on day one. A real link exposes details a local demo can hide, like whether the page works on a phone or survives a refresh.',
      'Once someone tries the link, I would ask them to save a book while I watch. If they get stuck on the first step, adding tags or charts is unlikely to help.',
      'Right. Those observations also help decide which shortcuts can stay. A basic design is fine if people understand it. Losing their saved books is a shortcut you need to fix.',
      'For the first release, write down one person, one task, and one link that lets them finish it. Then use their next obstacle to plan the following weekend.',
    ],
  },
  {
    title: 'Your first open-source contribution',
    turns: [
      'A new contributor opens a repository and sees hundreds of issues. How can they find one that they can actually help maintainers solve?',
      'Start with a project you have used. If a setup instruction confused you, you already have a concrete improvement and can test whether clearer wording helps.',
      'I would read the contribution guide and check recent issue comments before writing the patch. A small assignment may already be underway, or the team may prefer to discuss a change first.',
      'If the guide points to a test command, run it before editing. When something fails later, you will know whether your change caused it or your environment needed work.',
      'Then make the pull request easy to review. Show the behavior before and after, say what you tested, and keep unrelated formatting out of the diff.',
      'That is a good first contribution even if it takes one line. Fix a real problem, verify it, and give the maintainer enough context to say yes.',
    ],
  },
  {
    title: 'Building a developer portfolio',
    turns: [
      'If someone has two minutes to look at your developer portfolio, what should they learn before opening a single repository?',
      'What you built, who it was for, and what you were responsible for. A short explanation of one useful project makes those answers easier to find than a wall of technology logos.',
      'Show the decision that mattered. Maybe you kept the app usable on a slow connection by caching the last successful result. Explain the tradeoff and include a short demo.',
      'I also like seeing the limitation you would tackle next. It makes the demo easier to trust, especially if you explain how you would measure whether the next change helps.',
      'And please test every link in a private window. A clear case study loses its value fast when the demo needs your personal account or the repository link is broken.',
      'Start with your strongest project. Give it a working link, a specific problem, and one decision you can talk through. That is enough for a useful first conversation.',
    ],
  },
] as const;
