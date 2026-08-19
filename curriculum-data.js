// Seed curriculum data — Grade 5, Operations & Algebraic Thinking (US Common Core).
// Loaded into localStorage on first run only; after that, the user's saved
// copy (which they can extend from the UI) is the source of truth.
const CURRICULUM_SEED = [
  {
    unit: "Operations & Algebraic Thinking",
    standard: "5.OA.A.1",
    objective: "Evaluate expressions with parentheses",
    concept: "Order of operations is a convention, not a law of nature — brackets are the override switch when the default reading order gives the wrong meaning.",
    prerequisite: "Fluent four operations; multiplication as repeated addition.",
    misconception: "Treats PEMDAS as a strict six-rank ladder (multiplication always beats division). E.g. 20÷4×5 computed as 20÷(4×5)=1, not 25.",
    why: "The acronym reads as an ordered list to a 10-year-old; nothing signals that M/D and A/S are same-tier pairs."
  },
  {
    unit: "Operations & Algebraic Thinking",
    standard: "5.OA.A.1",
    objective: "Nested brackets and braces",
    concept: "( ), [ ], { } all mean exactly the same thing — the shape is for the eye, not the maths. Innermost first, working outward.",
    prerequisite: "Objective 1 secure.",
    misconception: "Believes there's a hierarchy by symbol shape — braces are 'bigger' so evaluated first/differently.",
    why: "They've just learned a hierarchy (order of operations) so expect one here too; bigger symbols visually suggest more importance."
  },
  {
    unit: "Operations & Algebraic Thinking",
    standard: "5.OA.A.2",
    objective: "Write expressions from words",
    concept: "An expression is a recipe, not an answer. Word order in English does not match symbol order in maths.",
    prerequisite: "Objectives 1-2.",
    misconception: "Literal transcription (writes symbols in spoken order, e.g. '8+7, then x2' -> 8+7x2) and reversal on subtract/divide ('subtract 6 from 20' -> 6-20).",
    why: "Five years of left-to-right reading habit; reversal prepositions like 'from'/'into' are small words that get skimmed."
  },
  {
    unit: "Operations & Algebraic Thinking",
    standard: "5.OA.A.2",
    objective: "Interpret expression size without evaluating",
    concept: "A bracketed expression can be treated as a single unevaluated object/chunk. Seeds algebra (3(x+y)).",
    prerequisite: "Objective 3; 'times as many' language.",
    misconception: "Calculates anyway instead of reasoning about the relationship — can't answer 'without computing.'",
    why: "Years of training that maths questions want a number at the end; not computing feels like guessing."
  },
  {
    unit: "Operations & Algebraic Thinking",
    standard: "5.OA.B.3",
    objective: "Generate two numerical patterns from two rules",
    concept: "Two rules from a shared start produce two parallel sequences; the interesting question is the relationship between them.",
    prerequisite: "Skip counting; multiplication facts to 12.",
    misconception: "Loses the shared starting point — starts sequences at the rule's number instead of 0.",
    why: "Grade 3-4 skip counting always starts at the first multiple, not zero; that habit is well-drilled and here breaks the comparison."
  },
  {
    unit: "Operations & Algebraic Thinking",
    standard: "5.OA.B.3",
    objective: "Relate corresponding terms",
    concept: "Corresponding terms across two sequences hold a constant multiplicative relationship, inherited from the ratio of the two rules.",
    prerequisite: "Objective 5; multiplicative vs additive comparison.",
    misconception: "Describes the relationship within a sequence ('it goes up by 3') instead of between the two sequences.",
    why: "Every prior pattern task asked about the term-to-term rule inside one sequence; this cross-sequence question wears familiar clothes."
  },
  {
    unit: "Operations & Algebraic Thinking",
    standard: "5.OA.B.3",
    objective: "Ordered pairs on the coordinate plane",
    concept: "Plotting corresponding term pairs produces a straight line through the origin - a geometric picture of the constant ratio and shared start.",
    prerequisite: "Objective 6; reading a grid.",
    misconception: "Coordinate reversal - plots (3,6) as three up, six across.",
    why: "No underlying reason exists for which axis is 'first' - pure convention; the vertical axis is visually dominant on a printed grid."
  }
];
