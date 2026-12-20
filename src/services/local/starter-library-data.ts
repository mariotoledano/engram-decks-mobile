import type { LibraryCard, LibraryDeck } from '@/services/local/library-format';
import {
  FILOSOFIA_COVER,
  HISTORIA_COVER,
  PSICOLOGIA_COVER,
  SALUD_COVER,
} from '@/services/local/starter-covers';

const CREATED_AT = '2026-12-20T20:00:00.000Z';

type SeedCard = readonly [front: string, back: string, tags: readonly string[]];

function objectId(value: number): string {
  return `674a1b00${value.toString(16).padStart(16, '0')}`;
}

function deckId(index: number): string {
  return objectId(0x100 + index);
}

function cardId(deckIndex: number, cardIndex: number): string {
  return objectId(0x1000 + deckIndex * 0x100 + cardIndex);
}

function buildDeck(
  index: number,
  name: string,
  description: string,
  tags: string[],
  coverType: LibraryDeck['coverType'],
  coverValue: string,
  cards: readonly SeedCard[],
): { deck: LibraryDeck; cards: LibraryCard[] } {
  const id = deckId(index);
  const builtCards = cards.map((item, offset) => {
    const [front, back, cardTags] = item;
    return {
      id: cardId(index, offset + 1),
      deckIds: [id],
      front,
      back,
      tags: [...cardTags],
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    };
  });
  return {
    deck: {
      id,
      name,
      description,
      tags,
      coverType,
      coverValue,
      flashcardOrder: builtCards.map((card) => card.id),
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
    cards: builtCards,
  };
}

const FILOSOFIA: readonly SeedCard[] = [
  [
    '¿Qué distingue, en Platón, el mundo inteligible del mundo sensible?',
    'El mundo sensible es el de las cosas particulares, cambiantes y accesibles a los sentidos. El inteligible es el de las Formas o Ideas: realidades estables, universales y captadas por el intelecto. El conocimiento verdadero, para Platón, apunta a ese segundo orden; la opinión se queda en el primero.',
    ['filosofia', 'platon', 'metafisica'],
  ],
  [
    '¿Qué pretende mostrar la alegoría de la caverna?',
    'Que la mayoría vive tomando sombras por realidades. La salida de la caverna representa el ascenso educativo desde la opinión hasta el conocimiento de las Formas, culminado en la Idea del Bien. El filósofo que regresa debe gobernar, aunque los prisioneros se burlen de él.',
    ['filosofia', 'platon', 'epistemologia'],
  ],
  [
    '¿Cómo articula Platón el alma en la República?',
    'Distingue una parte racional, una irascible o fogosa y una apetitiva. La justicia del alma consiste en que cada parte cumpla su función bajo el mando de la razón. Esa misma analogía se proyecta sobre las clases de la ciudad.',
    ['filosofia', 'platon', 'etica'],
  ],
  [
    '¿Qué significan acto y potencia en Aristóteles?',
    'La potencia es la capacidad de llegar a ser algo; el acto es la realización de esa capacidad. El cambio se explica como paso de lo que una cosa puede ser a lo que efectivamente es. El acto es anterior en sentido ontológico, porque solo se entiende la potencia respecto de un acto.',
    ['filosofia', 'aristoteles', 'metafisica'],
  ],
  [
    '¿Cuáles son las cuatro causas aristotélicas y qué pregunta responde cada una?',
    'La material responde de qué está hecha una cosa; la formal, qué es; la eficiente, qué la produce; la final, para qué existe. Explicar un fenómeno exige, en principio, dar cuenta de las cuatro, no solo de la causa eficiente al modo moderno.',
    ['filosofia', 'aristoteles', 'metafisica'],
  ],
  [
    '¿Qué es la eudaimonía en la Ética a Nicómaco?',
    'No es un placer pasajero ni un estado de ánimo, sino la vida lograda conforme a la virtud a lo largo del tiempo. Aristóteles la identifica con una actividad del alma según la razón. Requiere también ciertos bienes externos, pero no se reduce a ellos.',
    ['filosofia', 'aristoteles', 'etica'],
  ],
  [
    '¿Por qué la virtud ética es, para Aristóteles, un término medio?',
    'Porque se sitúa entre el exceso y el defecto relativos a nosotros, no en un punto aritmético universal. El valor, por ejemplo, media entre la temeridad y la cobardía. El medio lo determina la razón práctica, atendiendo a la situación.',
    ['filosofia', 'aristoteles', 'etica'],
  ],
  [
    '¿Qué establece el cogito cartesiano y qué no establece todavía?',
    'Que, aunque dude de todo, no puede dudar de que existe en tanto piensa: cogito, ergo sum. Asegura la existencia del yo pensante, pero no demuestra aún la existencia del mundo externo ni la fiabilidad de las ideas claras. Esas tesis requieren argumentos posteriores, entre ellos el de Dios no engañador.',
    ['filosofia', 'descartes', 'epistemologia'],
  ],
  [
    '¿En qué consiste el dualismo cartesiano de sustancias?',
    'Descartes distingue la res cogitans, cuya esencia es el pensamiento, de la res extensa, cuya esencia es la extensión. Mente y cuerpo son sustancias realmente distintas y, sin embargo, interactúan. El problema clásico es explicar esa interacción sin reducir una a la otra.',
    ['filosofia', 'descartes', 'metafisica'],
  ],
  [
    '¿Cuál es el problema de la inducción según Hume?',
    'Las inferencias que van de lo observado a lo no observado presuponen que el futuro se parecerá al pasado. Esa presuposición no se justifica ni a priori ni por experiencia, porque justificarla por experiencia sería circular. Hume concluye que la inducción descansa en el hábito, no en una demostración.',
    ['filosofia', 'hume', 'epistemologia'],
  ],
  [
    '¿Qué diferencia hay, en Hume, entre impresiones e ideas?',
    'Las impresiones son percepciones vivas e inmediatas, como una sensación o una pasión. Las ideas son copias menos intensas de esas impresiones. Toda idea simple debe poder rastrearse hasta una impresión; si no, es sospechosa.',
    ['filosofia', 'hume', 'epistemologia'],
  ],
  [
    '¿Qué distingue un juicio analítico de uno sintético?',
    'En el analítico, el predicado está contenido en el concepto del sujeto: «todo soltero es no casado». En el sintético, el predicado añade información: «este cuerpo pesa». Kant añade que hay sintéticos a priori, como los de la matemática y la física pura.',
    ['filosofia', 'kant', 'epistemologia'],
  ],
  [
    '¿Qué diferencia hay entre conocimiento a priori y a posteriori?',
    'El a priori no depende de la experiencia para justificarse; el a posteriori sí. A priori no significa innato: una verdad puede descubrirse con ocasión de la experiencia y, aun así, justificarse con independencia de ella. Kant usa esta distinción para delimitar qué puede aportar la razón pura.',
    ['filosofia', 'kant', 'epistemologia'],
  ],
  [
    '¿Qué son el fenómeno y el noúmeno en Kant?',
    'El fenómeno es el objeto tal como se nos aparece bajo las formas de la sensibilidad y las categorías del entendimiento. El noúmeno es la cosa en sí, pensable pero no cognoscible. El conocimiento teórico se limita al ámbito fenoménico.',
    ['filosofia', 'kant', 'metafisica'],
  ],
  [
    '¿Qué exige el imperativo categórico en su formulación de la ley universal?',
    'Obrar solo según máximas que puedas querer al mismo tiempo como ley universal. No depende de un fin deseado, a diferencia del imperativo hipotético. Una máxima que se autodestruye al universalizarse, como la falsa promesa, queda excluida.',
    ['filosofia', 'kant', 'etica'],
  ],
  [
    '¿Qué entiende Kant por autonomía de la voluntad?',
    'Que la voluntad se da a sí misma la ley moral, en lugar de recibirla de inclinaciones, costumbres o autoridades externas. La heteronomía es lo contrario: actuar por un motivo ajeno a la razón práctica. La dignidad humana se apoya en esa capacidad de autolegislación.',
    ['filosofia', 'kant', 'etica'],
  ],
  [
    '¿Por qué Hobbes justifica un soberano absoluto?',
    'En el estado de naturaleza, la igualdad y la escasez producen una guerra de todos contra todos. Los individuos pactan transferir su derecho de gobernarse a un soberano capaz de imponer paz. Sin ese poder común, los pactos serían meras palabras.',
    ['filosofia', 'hobbes', 'politica'],
  ],
  [
    '¿Qué es la voluntad general en Rousseau y en qué se distingue de la voluntad de todos?',
    'La voluntad general apunta al interés común; la voluntad de todos es la suma de intereses particulares. Pueden coincidir, pero no son lo mismo. Obedecer la voluntad general es, para Rousseau, obedecerse a sí mismo como ciudadano.',
    ['filosofia', 'rousseau', 'politica'],
  ],
  [
    '¿Qué función cumple el velo de la ignorancia en Rawls?',
    'Obliga a elegir principios de justicia sin saber qué posición ocuparemos en la sociedad: ni clase, ni talento, ni concepción del bien. Así se neutralizan ventajas arbitrarias. Rawls sostiene que de esa posición original se elegirían libertades básicas iguales y el principio de diferencia.',
    ['filosofia', 'rawls', 'politica'],
  ],
  [
    '¿En qué se distingue el utilitarismo de Bentham del de Mill?',
    'Bentham mide el placer de forma cuantitativa: intensidad, duración, certeza y extensión. Mill introduce una diferencia cualitativa: hay placeres superiores e inferiores, y es preferible ser un Sócrates insatisfecho que un necio satisfecho. Ambos juzgan las acciones por sus consecuencias para la felicidad general.',
    ['filosofia', 'utilitarismo', 'etica'],
  ],
  [
    '¿Qué quiere decir Nietzsche con la muerte de Dios?',
    'No es solo una tesis atea, sino el diagnóstico de que los valores cristianos y metafísicos han perdido su fuerza vinculante en la cultura europea. El riesgo es el nihilismo: que nada valga. La tarea es crear valores sin apelar a un trasmundo.',
    ['filosofia', 'nietzsche', 'etica'],
  ],
  [
    '¿Qué plantea el eterno retorno como prueba existencial?',
    'Imaginar que cada instante se repetirá infinitamente obliga a preguntar si afirmaríamos nuestra vida tal como es. No funciona primero como cosmología, sino como criterio de afirmación. Quien no puede querer el retorno vive todavía en el resentimiento o en la huida.',
    ['filosofia', 'nietzsche', 'etica'],
  ],
  [
    '¿Por qué Popper propone la falsabilidad como criterio de demarcación?',
    'Una teoría científica debe poder chocar con observaciones posibles; si es compatible con cualquier resultado, no informa. La corroboración nunca verifica de modo definitivo, pero un contraejemplo puede refutar. El psicoanálisis o el marxismo dogmático, según Popper, se inmunizan frente a la refutación.',
    ['filosofia', 'popper', 'ciencia'],
  ],
  [
    '¿Qué es un paradigma en Kuhn?',
    'Un conjunto de problemas, métodos y ejemplos compartidos que orienta la ciencia normal. Las anomalías acumuladas pueden provocar una crisis y un cambio de paradigma, o revolución científica. Los paradigmas sucesivos son, en buena medida, inconmensurables: no se traducen sin resto.',
    ['filosofia', 'kuhn', 'ciencia'],
  ],
  [
    '¿Qué prescribe la navaja de Ockham?',
    'No multiplicar entidades sin necesidad. Entre explicaciones que dan cuenta de los mismos hechos, se prefiere la que postula menos supuestos. No garantiza la verdad, pero disciplina la ontología y evita hipótesis ociosas.',
    ['filosofia', 'metodologia'],
  ],
  [
    '¿Cuál es el problema mente-cuerpo?',
    'Explicar cómo se relacionan los estados mentales, con su carácter subjetivo, y los procesos físicos del cerebro y el cuerpo. El dualismo afirma dos tipos de realidad; el fisicalismo reduce o superviene lo mental a lo físico. El problema persiste porque la experiencia consciente no se deja describir solo en tercera persona.',
    ['filosofia', 'mente'],
  ],
  [
    '¿Qué sostiene el compatibilismo sobre el libre albedrío?',
    'Que la libertad no exige indeterminismo. Una acción es libre si procede de los deseos y deliberaciones del agente, aunque esos estados tengan causas. El incompatibilista replica que, si todo está determinado, no pudimos haber actuado de otro modo en el sentido relevante.',
    ['filosofia', 'libre-albedrio'],
  ],
  [
    '¿Qué oposición ética ilustra el dilema del tranvía?',
    'El consecuencialista tiende a desviar el tranvía para salvar a cinco, porque importa el resultado agregado. El deontólogo puede rechazar usar a una persona como medio, aunque el saldo sea peor. El dilema no resuelve la disputa, pero obliga a explicitar qué principio se está aplicando.',
    ['filosofia', 'etica'],
  ],
  [
    '¿Por qué los casos de Gettier ponen en crisis la definición clásica de conocimiento?',
    'La definición tradicional dice que saber es tener una creencia verdadera y justificada. Gettier muestra casos en que esa triple condición se cumple y, sin embargo, la verdad es accidental. Desde entonces se buscan condiciones adicionales, como la fiabilidad del proceso o la ausencia de derrotadores.',
    ['filosofia', 'epistemologia', 'gettier'],
  ],
  [
    '¿En qué consiste la mayéutica socrática?',
    'En un interrogatorio que no transmite doctrina, sino que ayuda al interlocutor a dar a luz lo que ya estaba implícito en sus creencias. Sócrates finge ignorancia para desmontar definiciones apresuradas. El resultado suele ser aporético: se sabe que no se sabía.',
    ['filosofia', 'socrates', 'metodo'],
  ],
  [
    '¿Qué significa, en Sartre, que la existencia precede a la esencia?',
    'Que el ser humano no nace con una naturaleza prefijada que determine su sentido. Primero existe, se proyecta y se define por sus actos. De ahí la responsabilidad radical: no hay una esencia que excuse las elecciones.',
    ['filosofia', 'sartre', 'existencialismo'],
  ],
  [
    '¿Qué distingue la ética normativa de la metaética?',
    'La ética normativa pregunta qué debemos hacer o qué es una vida buena: deontología, utilitarismo, ética de virtudes. La metaética pregunta qué tipo de discurso es el moral: si hay hechos morales, si los juicios expresan emociones o si son susceptibles de verdad. Confundir ambos planos mezcla la justificación de normas con el análisis de su significado.',
    ['filosofia', 'etica', 'metaetica'],
  ],
];

const PSICOLOGIA: readonly SeedCard[] = [
  [
    '¿Qué diferencia hay entre memoria icónica y memoria ecoica?',
    'La icónica es el registro sensorial visual, de gran capacidad y duración muy breve, del orden de cientos de milisegundos. La ecoica es el registro auditivo, algo más prolongado, de unos pocos segundos. Ambas retienen información bruta antes de que la atención seleccione qué pasa a la memoria de trabajo.',
    ['psicologia', 'memoria', 'percepcion'],
  ],
  [
    '¿Cuáles son los componentes del modelo de memoria de trabajo de Baddeley?',
    'El ejecutivo central coordina y asigna atención. El bucle fonológico retiene material verbal; la agenda visoespacial, material visual y espacial; el búfer episódico integra información de distintas fuentes con la memoria a largo plazo. El modelo sustituye la idea de un almacén unitario de corto plazo.',
    ['psicologia', 'memoria', 'baddeley'],
  ],
  [
    '¿Por qué la cifra de Miller, 7 ± 2, no describe bien la capacidad actual de la memoria de trabajo?',
    'Miller estimó el número de chunks que caben en la memoria inmediata. Trabajos posteriores, como los de Cowan, sitúan el foco atencional más cerca de cuatro unidades cuando se controla el repaso y el agrupamiento. La capacidad depende del tipo de material y de las estrategias de codificación.',
    ['psicologia', 'memoria', 'atencion'],
  ],
  [
    '¿Qué distingue la memoria a corto plazo de la memoria a largo plazo?',
    'La de corto plazo mantiene una cantidad limitada de información durante segundos si no se repasa. La de largo plazo almacena conocimientos y experiencias durante periodos mucho mayores, con capacidad prácticamente ilimitada. El paso de una a otra depende de la codificación, no solo del tiempo de exposición.',
    ['psicologia', 'memoria'],
  ],
  [
    '¿Qué diferencia hay entre memoria episódica y memoria semántica?',
    'La episódica recupera acontecimientos situados en un tiempo y un lugar, con sensación de revivir. La semántica almacena hechos y conceptos desligados del episodio en que se aprendieron. Ambas son declarativas: su contenido puede verbalizarse, a diferencia de la memoria procedimental.',
    ['psicologia', 'memoria', 'tulving'],
  ],
  [
    '¿Qué caracteriza a la memoria procedimental?',
    'Almacena habilidades y hábitos, como montar en bicicleta o teclear. Se expresa en la ejecución, no en un relato verbal, y suele ser resistente al olvido declarativo. Depende en gran medida de circuitos estriatales y cerebelosos.',
    ['psicologia', 'memoria'],
  ],
  [
    '¿Qué afirma la teoría de los niveles de procesamiento de Craik y Lockhart?',
    'Que la huella de memoria depende de la profundidad con que se procesa el material. Un análisis semántico, que atiende al significado, produce recuerdos más duraderos que un análisis superficial de rasgos físicos o fonológicos. El repaso de mantenimiento, sin elaboración, apenas mejora el recuerdo a largo plazo.',
    ['psicologia', 'memoria', 'codificacion'],
  ],
  [
    '¿Qué dice el principio de especificidad de la codificación?',
    'Que el recuerdo mejora cuando las claves de recuperación coinciden con las condiciones de codificación. El contexto, el estado interno o el tipo de pregunta pueden servir de clave. Por eso reconocer no equivale siempre a poder evocar libremente.',
    ['psicologia', 'memoria', 'tulving'],
  ],
  [
    '¿Qué muestra la curva del olvido de Ebbinghaus?',
    'Que el olvido es rápido al principio y luego se ralentiza. Ebbinghaus lo midió con sílabas sin sentido y el método de ahorro en el reaprendizaje. La curva no implica que todo se olvide igual: el significado, la emoción y el repaso espaciado modifican la pendiente.',
    ['psicologia', 'memoria', 'ebbinghaus'],
  ],
  [
    '¿Qué diferencia hay entre interferencia proactiva y retroactiva?',
    'En la proactiva, lo aprendido antes dificulta recordar lo aprendido después. En la retroactiva, lo nuevo interfiere con el recuerdo de lo anterior. Ambas explican olvidos que no se deben solo al paso del tiempo.',
    ['psicologia', 'memoria', 'interferencia'],
  ],
  [
    '¿Qué demuestra el efecto cóctel en la atención selectiva?',
    'Que podemos seguir una conversación e ignorar otras, pero un estímulo relevante, como el propio nombre, puede irrumpir desde el canal no atendido. Eso sugiere un filtro atenuado, no un bloqueo total. La selección ocurre pronto, aunque no de forma absoluta.',
    ['psicologia', 'atencion'],
  ],
  [
    '¿Por qué la atención dividida tiene un coste?',
    'Porque los recursos atencionales son limitados. Dos tareas concurrentes interfieren más si compiten por el mismo código, verbal o espacial, o si ambas exigen control ejecutivo. La práctica puede automatizar componentes, pero no elimina el límite central.',
    ['psicologia', 'atencion'],
  ],
  [
    '¿Qué distingue el Sistema 1 del Sistema 2 en Kahneman?',
    'El Sistema 1 es rápido, automático y asociativo; produce intuiciones con poco esfuerzo. El Sistema 2 es lento, serial y costoso; interviene cuando hay que verificar, calcular o inhibir una respuesta impulsiva. Muchos sesgos surgen cuando el Sistema 2 acepta sin crítica la propuesta del Sistema 1.',
    ['psicologia', 'decision', 'kahneman'],
  ],
  [
    '¿En qué consiste la heurística de disponibilidad?',
    'Estimar la frecuencia o probabilidad de un suceso según la facilidad con que vienen ejemplos a la mente. Lo reciente, lo vívido o lo mediático parece más frecuente de lo que es. La heurística ahorra esfuerzo, pero distorsiona juicios de riesgo.',
    ['psicologia', 'heuristica', 'kahneman'],
  ],
  [
    '¿Qué error produce la heurística de representatividad?',
    'Juzgar la probabilidad de pertenencia por el parecido con un estereotipo, ignorando la tasa base. El caso clásico es preferir la descripción de «bibliotecaria» a la de «cajera» aunque las tasas base hagan más probable lo segundo. También alimenta la falacia del jugador.',
    ['psicologia', 'heuristica'],
  ],
  [
    '¿Qué es el efecto de anclaje?',
    'Que un valor inicial, aunque sea arbitrario, sesga la estimación posterior. El ajuste a partir del ancla suele ser insuficiente. Aparece en precios, sentencias y negociaciones, incluso cuando el ancla se sabe irrelevante.',
    ['psicologia', 'heuristica', 'sesgo'],
  ],
  [
    '¿En qué consiste el sesgo de confirmación?',
    'Buscar, interpretar y recordar información de modo que favorezca la hipótesis previa. No es solo terquedad: también opera al formular preguntas que solo pueden confirmar. Por eso el contraste con evidencia adversa tiene que diseñarse de forma explícita.',
    ['psicologia', 'sesgo'],
  ],
  [
    '¿Qué mide el efecto Stroop?',
    'La interferencia entre la lectura automática de una palabra de color y la tarea de nombrar el color de la tinta. Si la palabra «rojo» está escrita en azul, el tiempo de respuesta aumenta. Muestra que un proceso automatizado puede competir con el control ejecutivo.',
    ['psicologia', 'atencion', 'stroop'],
  ],
  [
    '¿Qué se asocia en el condicionamiento clásico?',
    'Un estímulo neutro, tras emparejarse con un estímulo incondicionado que ya provoca una respuesta, acaba provocando una respuesta condicionada. Pavlov lo demostró con el reflejo salival. La extinción reduce la respuesta, pero no borra necesariamente el aprendizaje.',
    ['psicologia', 'aprendizaje', 'pavlov'],
  ],
  [
    '¿Qué diferencia hay entre refuerzo y castigo en el condicionamiento operante?',
    'El refuerzo aumenta la probabilidad futura de una conducta; el castigo la disminuye. Ambos pueden ser positivos, si se añade un estímulo, o negativos, si se retira. El refuerzo negativo no es un castigo: quitar algo aversivo fortalece la conducta.',
    ['psicologia', 'aprendizaje', 'skinner'],
  ],
  [
    '¿Qué añade el aprendizaje observacional de Bandura al esquema estímulo-respuesta?',
    'Que se puede aprender viendo a un modelo, sin ejecutar todavía la conducta ni recibir refuerzo directo. El experimento del muñeco Bobo mostró imitación de agresión. La autoeficacia, la atención al modelo y la motivación median si lo aprendido se pone en práctica.',
    ['psicologia', 'aprendizaje', 'bandura'],
  ],
  [
    '¿Qué describe la situación extraña de Ainsworth?',
    'Un procedimiento para clasificar el apego infantil a partir de separaciones y reencuentros con el cuidador. El apego seguro usa al cuidador como base; el evitativo minimiza el contacto; el ambivalente combina búsqueda y resistencia. Más tarde se añadió el patrón desorganizado.',
    ['psicologia', 'desarrollo', 'apego'],
  ],
  [
    '¿Cuál es la secuencia de las etapas cognitivas de Piaget?',
    'Sensoriomotora, preoperacional, operaciones concretas y operaciones formales. Cada etapa reorganiza los esquemas mediante asimilación y acomodación. La crítica universitaria señala desfases, variaciones culturales y que el razonamiento formal no aparece de modo tan uniforme como el modelo sugiere.',
    ['psicologia', 'desarrollo', 'piaget'],
  ],
  [
    '¿Qué es la zona de desarrollo próximo de Vygotsky?',
    'La distancia entre lo que el aprendiz puede hacer solo y lo que puede hacer con ayuda de alguien más competente. La enseñanza eficaz se sitúa en esa zona, no solo en el nivel ya consolidado. El lenguaje y la interacción social son instrumentos del desarrollo, no meros acompañantes.',
    ['psicologia', 'desarrollo', 'vygotsky'],
  ],
  [
    '¿Qué diferencia hay entre inteligencia fluida e inteligencia cristalizada?',
    'La fluida es la capacidad de razonar con problemas nuevos, independiente en lo posible del conocimiento acumulado. La cristalizada es el uso de conocimientos y habilidades ya adquiridos. Con la edad, la fluida tiende a declinar antes que la cristalizada.',
    ['psicologia', 'inteligencia', 'cattell'],
  ],
  [
    '¿Qué es la teoría de la mente?',
    'La capacidad de atribuir creencias, deseos e intenciones a uno mismo y a otros, y de entender que esas creencias pueden ser falsas. La tarea de falsa creencia, como Sally-Anne, se usa para evaluarla en niños. Su alteración se ha estudiado en el autismo, aunque no agota ese cuadro.',
    ['psicologia', 'cognicion-social'],
  ],
  [
    '¿Qué predice la teoría de la disonancia cognitiva de Festinger?',
    'Que sostener cogniciones incompatibles genera malestar y motiva a reducir la inconsistencia. Tras una decisión difícil, solemos revalorizar la opción elegida. En el experimento de la tarea aburrida, quienes recibieron menos pago justificaron más la tarea, porque no tenían una justificación externa suficiente.',
    ['psicologia', 'actitudes', 'festinger'],
  ],
  [
    '¿Qué es el efecto de mera exposición?',
    'Que la repetición de un estímulo, incluso sin refuerzo, tiende a aumentar el agrado hacia él. Zajonc lo interpretó como un efecto afectivo previo al reconocimiento consciente. Tiene límites: la saturación o un estímulo inicialmente aversivo pueden invertir el efecto.',
    ['psicologia', 'actitudes', 'zajonc'],
  ],
  [
    '¿Qué es el priming?',
    'La facilitación del procesamiento de un estímulo por la presentación previa de otro relacionado. Puede ser semántico, perceptivo o afectivo, y a menudo opera sin intención. Algunos efectos de priming social han resultado difíciles de replicar, así que conviene distinguir el fenómeno de laboratorio robusto de las extrapolaciones amplias.',
    ['psicologia', 'memoria', 'priming'],
  ],
  [
    '¿Qué demostró Loftus sobre la maleabilidad de la memoria?',
    'Que la información posterior al suceso puede alterar el recuerdo, hasta el punto de implantar detalles falsos. El efecto de desinformación aparece, por ejemplo, al preguntar por un «stop» cuando había un «ceda el paso». La confianza subjetiva no garantiza exactitud.',
    ['psicologia', 'memoria', 'loftus'],
  ],
  [
    '¿Qué funciones se atribuyen al control ejecutivo?',
    'Actualizar la memoria de trabajo, inhibir respuestas dominantes y cambiar de tarea o de regla. No es un homúnculo, sino un conjunto de procesos que coordinan la conducta dirigida a metas. Lesiones prefrontales pueden preservar el conocimiento y, aun así, desorganizar la acción.',
    ['psicologia', 'funciones-ejecutivas'],
  ],
  [
    '¿Qué papel tiene el sueño en la consolidación de la memoria?',
    'Durante el sueño se reactivan y estabilizan huellas recientes, reduciendo la interferencia. El sueño de ondas lentas se ha asociado sobre todo a la memoria declarativa; el REM, a ciertos aprendizajes emocionales y procedimentales, aunque la división no es absoluta. Privar de sueño después de estudiar empeora el recuerdo posterior.',
    ['psicologia', 'memoria', 'sueno'],
  ],
];

const FINANZAS: readonly SeedCard[] = [
  [
    '¿Por qué el interés compuesto no es lo mismo que sumar el interés simple cada año?',
    'En el interés compuesto, los intereses de cada periodo se incorporan al capital y generan a su vez intereses. El crecimiento es exponencial, no lineal. A horizontes largos, una diferencia pequeña de tipo produce una diferencia grande de capital final.',
    ['finanzas', 'interes-compuesto'],
  ],
  [
    '¿Cómo erosiona la inflación el poder adquisitivo?',
    'Si los precios suben y el saldo nominal no, cada unidad monetaria compra menos bienes. Un 3 % anual durante diez años reduce de forma notable el valor real de un efectivo que no rinde. Por eso hay que comparar rentabilidades reales, no solo nominales.',
    ['finanzas', 'inflacion'],
  ],
  [
    '¿Qué relación establece la ecuación de Fisher entre tipo nominal, tipo real e inflación?',
    'Aproximadamente, el tipo real es el nominal menos la inflación. De forma exacta, (1 + i) = (1 + r)(1 + π). Si un depósito paga un 2 % y la inflación es un 3 %, el tipo real es negativo: se gana dinero nominal y se pierde poder de compra.',
    ['finanzas', 'fisher', 'inflacion'],
  ],
  [
    '¿Qué diferencia hay entre TIN y TAE?',
    'El TIN es el tipo nominal anual, sin recoger necesariamente la frecuencia de capitalización ni las comisiones. La TAE incorpora la capitalización y, en productos de crédito o ahorro regulados, los costes obligatorios. Comparar ofertas por el TIN puede invertir el ranking real.',
    ['finanzas', 'tae', 'credito'],
  ],
  [
    '¿Para qué sirve un fondo de emergencia y qué no debe hacer?',
    'Cubre gastos imprevistos o una pérdida temporal de ingresos sin vender activos a destiempo ni endeudarse a tipo alto. Suele dimensionarse en meses de gastos esenciales, no de ingresos brutos. No es un vehículo de rentabilidad: su virtud es la liquidez y la estabilidad.',
    ['finanzas', 'ahorro', 'liquidez'],
  ],
  [
    '¿Qué es el coste de oportunidad de una decisión financiera?',
    'El valor de la mejor alternativa a la que se renuncia. Guardar todo el ahorro en cuenta corriente tiene un coste de oportunidad igual al rendimiento real que podría obtenerse con un riesgo aceptable. Ignorarlo hace parecer «gratis» una opción que en realidad es cara.',
    ['finanzas', 'coste-oportunidad'],
  ],
  [
    '¿Por qué la diversificación reduce el riesgo de una cartera?',
    'Porque los activos no se mueven al unísono. El riesgo específico de una empresa puede compensarse con el de otra; el riesgo de mercado, no. Diversificar no maximiza el rendimiento esperado: reduce la varianza para un nivel dado de rentabilidad.',
    ['finanzas', 'diversificacion', 'riesgo'],
  ],
  [
    '¿Qué diferencia hay entre riesgo sistemático y riesgo idiosincrático?',
    'El sistemático afecta al conjunto del mercado: ciclo, tipos, inflación. El idiosincrático es propio de un emisor o sector. El mercado remunera sobre todo el riesgo que no se puede diversificar; concentrar la cartera en un solo valor añade riesgo no remunerado.',
    ['finanzas', 'riesgo', 'capm'],
  ],
  [
    '¿Qué es la prima de riesgo de un activo?',
    'El exceso de rentabilidad esperada respecto de un activo considerado libre de riesgo, como una letra del Tesoro de alta calidad. Compensa la incertidumbre adicional. Una prima alta no es un regalo: indica que el mercado exige más por soportar más riesgo.',
    ['finanzas', 'prima-riesgo'],
  ],
  [
    '¿Por qué el horizonte temporal cambia la asignación de activos?',
    'A corto plazo, la volatilidad puede obligar a vender en un mal momento. A largo plazo, hay más tiempo para recuperar caídas, aunque eso no elimina el riesgo de una pérdida permanente. El horizonte relevante es el de la necesidad de liquidez, no una edad abstracta.',
    ['finanzas', 'horizonte', 'inversion'],
  ],
  [
    '¿Qué es la liquidez de un activo?',
    'La facilidad para convertirlo en dinero sin una pérdida grande de precio ni un retraso largo. Un inmueble o una participación en una empresa no cotizada pueden ser valiosos y, aun así, poco líquidos. Confundir riqueza con liquidez es un error frecuente de planificación.',
    ['finanzas', 'liquidez'],
  ],
  [
    '¿Cómo funciona un préstamo con sistema de amortización francés?',
    'La cuota periódica es constante. Al principio, la mayor parte es interés; al final, predomina la amortización de capital. Adelantar pagos reduce intereses futuros, pero hay que comprobar si el contrato permite amortización anticipada sin comisión.',
    ['finanzas', 'credito', 'amortizacion'],
  ],
  [
    '¿Por qué una tarjeta revolving puede resultar mucho más cara de lo que sugiere su cuota mínima?',
    'Porque el saldo no se liquida al mes y el tipo suele ser elevado. Pagar solo el mínimo alarga el plazo y multiplica los intereses. La TAE, no la cuota, es la magnitud adecuada para comparar ese crédito con otras fuentes de financiación.',
    ['finanzas', 'credito', 'revolving'],
  ],
  [
    '¿Qué ventaja estructural tiene un fondo indexado frente a uno de gestión activa?',
    'Replica un índice con costes bajos y no depende de acertar qué valores batirán al mercado. La gestión activa puede superar al índice antes de comisiones, pero después de costes la mayoría no lo hace de forma persistente. El índice no elimina el riesgo de mercado: elimina el riesgo de selección del gestor.',
    ['finanzas', 'fondos', 'indexacion'],
  ],
  [
    '¿Qué mide el TER de un fondo?',
    'Los gastos corrientes anuales como porcentaje del patrimonio: gestión, depósito y otros costes operativos. Un TER más alto exige una rentabilidad bruta mayor solo para empatar. No incluye necesariamente todos los costes de transacción internos.',
    ['finanzas', 'fondos', 'costes'],
  ],
  [
    '¿Qué pretende la inversión periódica o dollar-cost averaging?',
    'Invertir una cantidad fija a intervalos regulares, de modo que se compran más participaciones cuando el precio baja y menos cuando sube. Reduce el riesgo de entrar todo el capital en un máximo. No garantiza un mejor resultado que invertir de golpe si el mercado tiene deriva positiva; su ventaja es conductual y de calendario.',
    ['finanzas', 'inversion'],
  ],
  [
    '¿Por qué la deuda a tipo alto es el reverso del interés compuesto?',
    'Si no se amortiza, los intereses se capitalizan y la deuda crece sola. Un tipo del 20 % duplica el saldo en pocos años si no hay pagos. Por eso priorizar la cancelación de deudas caras suele rendir más, en términos ciertos, que buscar rentabilidad incierta en el mercado.',
    ['finanzas', 'deuda', 'interes-compuesto'],
  ],
  [
    '¿Qué riesgo asume quien avala un préstamo?',
    'Queda obligado a pagar si el deudor principal incumple. El aval no es un gesto simbólico: puede ejecutarse sobre el patrimonio del avalista. Antes de firmar hay que conocer el importe, el plazo y si el aval es solidario.',
    ['finanzas', 'credito', 'aval'],
  ],
  [
    '¿Qué diferencia hay entre prima, franquicia y copago en un seguro?',
    'La prima es lo que se paga por la cobertura. La franquicia es la parte del siniestro que asume el asegurado antes de que pague la aseguradora. El copago es una participación fija o porcentual en cada uso. Una prima baja con franquicia alta traslada riesgo al asegurado.',
    ['finanzas', 'seguros'],
  ],
  [
    '¿Qué diferencia hay, en el IRPF, entre base imponible y base liquidable?',
    'La base imponible recoge las rentas netas según las reglas del impuesto. La base liquidable resulta de aplicar reducciones previstas por la ley, como ciertas aportaciones a sistemas de previsión. El tipo se aplica sobre la base liquidable, no sobre el salario bruto.',
    ['finanzas', 'fiscalidad', 'irpf'],
  ],
  [
    '¿Por qué el tipo marginal no es lo mismo que el tipo medio?',
    'El marginal es el tipo que grava el último euro de base. El medio es la cuota total dividida por la base. En un impuesto progresivo, el marginal supera al medio. Decir «estoy en el 37 %» no significa que todo el ingreso tribute a ese tipo.',
    ['finanzas', 'fiscalidad'],
  ],
  [
    '¿Qué restricción importante tienen muchos planes de pensiones respecto de la liquidez?',
    'Las aportaciones pueden reducir la base imponible, pero el rescate está limitado a supuestos tasados y tributa como rendimiento del trabajo. El ahorro fiscal de hoy se paga, en parte, con iliquidez y con impuestos mañana. Conviene comparar el tipo marginal actual con el esperado en el rescate.',
    ['finanzas', 'pensiones', 'fiscalidad'],
  ],
  [
    '¿Por qué una subida de tipos de interés hace caer el precio de un bono ya emitido?',
    'El cupón del bono antiguo queda fijo. Si el mercado ofrece tipos más altos, ese cupón resulta menos atractivo y el precio baja hasta igualar la rentabilidad. Cuanto mayor es la duración, más sensible es el precio a ese movimiento.',
    ['finanzas', 'renta-fija', 'tipos'],
  ],
  [
    '¿Qué información resume la curva de tipos?',
    'Relaciona el rendimiento de la deuda de un mismo emisor con distintos plazos. Una curva creciente es lo habitual: prestar a más largo exige más rentabilidad. Una inversión de la curva, con tipos cortos por encima de los largos, se ha asociado históricamente a expectativas de desaceleración.',
    ['finanzas', 'renta-fija', 'curva-tipos'],
  ],
  [
    '¿Qué pregunta responde el valor actual neto?',
    'Si el valor presente de los flujos futuros, descontados a un tipo que refleje el riesgo y el coste de oportunidad, supera el desembolso inicial. Un VAN positivo indica que el proyecto crea valor respecto de esa tasa de descuento. Cambiar la tasa puede cambiar la decisión.',
    ['finanzas', 'van', 'valor-temporal'],
  ],
  [
    '¿Qué es el sesgo del presente en las decisiones de ahorro?',
    'Dar un peso desproporcionado a la recompensa inmediata frente a una mayor recompensa futura. Explica por qué se aplaza el ahorro aunque se reconozca su conveniencia. Compromisos automáticos, como una transferencia el día de cobro, reducen la necesidad de fuerza de voluntad repetida.',
    ['finanzas', 'conductual', 'sesgo'],
  ],
  [
    '¿Qué afirma la aversión a las pérdidas de Kahneman y Tversky?',
    'Que una pérdida duele más de lo que alegra una ganancia de igual magnitud. Eso puede llevar a mantener inversiones perdedoras para no realizar la pérdida, o a vender ganadoras demasiado pronto. El marco de referencia, no solo el resultado final, determina la decisión.',
    ['finanzas', 'conductual', 'kahneman'],
  ],
  [
    '¿Qué cubre el Fondo de Garantía de Depósitos en España?',
    'Garantiza los depósitos dinerarios de cada titular en cada entidad hasta 100 000 euros, con las condiciones legales vigentes. No cubre acciones, fondos de inversión ni la pérdida de valor de mercado. Diversificar entidades importa si se superan esos límites en efectivo.',
    ['finanzas', 'depositos', 'regulacion'],
  ],
  [
    '¿Qué es el apalancamiento financiero?',
    'Usar deuda para aumentar la exposición a un activo. Amplifica ganancias si el rendimiento supera el coste de la deuda, y amplifica pérdidas en el caso contrario. El apalancamiento no crea rentabilidad esperada por sí mismo: redistribuye el riesgo hacia el patrimonio propio.',
    ['finanzas', 'apalancamiento', 'riesgo'],
  ],
  [
    '¿Por qué la correlación importa más que el número de activos?',
    'Diez activos muy correlacionados se comportan casi como uno solo. La reducción de riesgo aparece cuando las correlaciones son bajas o negativas. En una crisis, muchas correlaciones aumentan, justo cuando más se necesita la diversificación.',
    ['finanzas', 'diversificacion', 'correlacion'],
  ],
  [
    '¿Qué límite tiene la regla presupuestaria 50/30/20?',
    'Propone destinar un 50 % a necesidades, un 30 % a deseos y un 20 % a ahorro o deuda. Es una heurística, no una ley. En ciudades caras, con ingresos bajos o con deudas a tipo alto, los porcentajes pueden ser inviables o insuficientes. Lo decisivo es el flujo de caja real y el coste de las deudas.',
    ['finanzas', 'presupuesto'],
  ],
  [
    '¿Qué dice la regla del 4 % y cuáles son sus cautelas?',
    'Sugiere que retirar cada año un 4 % del capital inicial, ajustado por inflación, ha sido históricamente sostenible en carteras mixtas a horizontes de unos treinta años, según estudios como el de Bengen. Depende del periodo histórico, de los costes, de la fiscalidad y de la secuencia de rentabilidades. No es una garantía para cualquier cartera ni para cualquier país.',
    ['finanzas', 'jubilacion', 'regla-4'],
  ],
];

const SALUD: readonly SeedCard[] = [
  [
    '¿Qué es la homeostasis?',
    'El mantenimiento de variables internas, como temperatura, pH o glucemia, dentro de un rango compatible con la vida. No es inmovilidad: el organismo corrige desviaciones de forma continua. Casi todos los sistemas fisiológicos participan en esa regulación.',
    ['salud', 'fisiologia', 'homeostasis'],
  ],
  [
    '¿Por qué predomina la retroalimentación negativa en la regulación fisiológica?',
    'Porque la respuesta se opone al cambio que la desencadenó y devuelve la variable hacia el punto de ajuste. La positiva amplifica el cambio, como en el parto o en la coagulación, y necesita un mecanismo de corte. Sin retroalimentación negativa, pequeñas perturbaciones se descontrolarían.',
    ['salud', 'fisiologia', 'feedback'],
  ],
  [
    '¿Qué fases tiene un potencial de acción neuronal?',
    'Despolarización por entrada de sodio, repolarización por salida de potasio e hiperpolarización breve. El umbral se alcanza cuando la despolarización abre suficientes canales de sodio dependientes de voltaje. La amplitud es todo o nada: cambia la frecuencia, no el tamaño del pico.',
    ['salud', 'neurofisiologia'],
  ],
  [
    '¿Qué impide el periodo refractario?',
    'Que un segundo potencial de acción se dispare de inmediato. En el absoluto, los canales de sodio están inactivados; en el relativo, hace falta un estímulo mayor. Eso limita la frecuencia máxima de disparo y contribuye a que el impulso avance en un solo sentido.',
    ['salud', 'neurofisiologia'],
  ],
  [
    '¿Cómo se transmite una sinapsis química?',
    'El potencial de acción abre canales de calcio en el terminal, las vesículas liberan neurotransmisor y este se une a receptores de la célula postsináptica. El efecto puede ser excitador o inhibidor según el receptor y el ion implicado. La señal termina por recaptación, degradación enzimática o difusión.',
    ['salud', 'neurofisiologia', 'sinapsis'],
  ],
  [
    '¿Qué ocurre en sístole y en diástole?',
    'En sístole, los ventrículos se contraen y expulsan sangre. En diástole, se relajan y se llenan. Las válvulas auriculoventriculares y semilunares se abren y cierran por diferencias de presión, no por un músculo propio.',
    ['salud', 'cardiovascular'],
  ],
  [
    '¿Cómo se calcula el gasto cardíaco?',
    'Es el producto de la frecuencia cardíaca por el volumen sistólico. Un adulto en reposo mueve del orden de 5 litros por minuto. El ejercicio puede multiplicarlo aumentando ambos factores, con límites impuestos por el llenado y la contractilidad.',
    ['salud', 'cardiovascular'],
  ],
  [
    '¿Qué representan la presión sistólica y la diastólica?',
    'La sistólica es la presión máxima en las arterias durante la eyección ventricular. La diastólica es la mínima, durante la relajación. La presión de pulso es su diferencia; la presión arterial media se aproxima a la diastólica más un tercio de esa diferencia.',
    ['salud', 'cardiovascular', 'presion-arterial'],
  ],
  [
    '¿Qué condiciones favorecen el intercambio de gases en el alvéolo?',
    'Una gran superficie, una barrera muy fina y un gradiente de presión parcial. El oxígeno pasa del alvéolo a la sangre; el dióxido de carbono, en sentido contrario. Si se engrosa la membrana o se reduce la ventilación de alvéolos perfundidos, el intercambio empeora.',
    ['salud', 'respiratorio'],
  ],
  [
    '¿Qué describe la curva de disociación de la hemoglobina?',
    'La relación entre la presión parcial de oxígeno y el porcentaje de saturación. Su forma sigmoidea permite cargar casi por completo en el pulmón y descargar con facilidad en los tejidos. Un desplazamiento cambia la afinidad sin cambiar la forma general de la curva.',
    ['salud', 'respiratorio', 'hemoglobina'],
  ],
  [
    '¿Qué es el efecto Bohr?',
    'La disminución de la afinidad de la hemoglobina por el oxígeno cuando aumentan el CO2 o la acidez. En los tejidos activos, eso facilita la descarga de oxígeno. En el pulmón, al bajar el CO2, la afinidad aumenta y se favorece la carga.',
    ['salud', 'respiratorio', 'bohr'],
  ],
  [
    '¿Qué es la filtración glomerular?',
    'El paso de plasma, sin proteínas grandes ni células, desde los capilares del glomérulo hacia la cápsula de Bowman. La tasa de filtración depende de la presión hidrostática neta y de la superficie y permeabilidad de la barrera. Es el primer paso de la formación de orina.',
    ['salud', 'renal'],
  ],
  [
    '¿Cómo actúa la hormona antidiurética sobre el equilibrio hídrico?',
    'Aumenta la reabsorción de agua en el túbulo colector al insertar acuaporinas. Se libera cuando sube la osmolaridad plasmática o baja mucho el volumen. El resultado es una orina más concentrada y una menor pérdida de agua.',
    ['salud', 'renal', 'adh'],
  ],
  [
    '¿Qué desencadena el sistema renina-angiotensina-aldosterona?',
    'Una caída de la presión de perfusión renal, entre otras señales, estimula la liberación de renina. Esta inicia la formación de angiotensina II, que vasoconstricta y favorece la aldosterona. La aldosterona aumenta la reabsorción de sodio y, con ella, la de agua, elevando el volumen y la presión.',
    ['salud', 'renal', 'sraa'],
  ],
  [
    '¿Qué efectos opuestos tienen la insulina y el glucagón sobre la glucemia?',
    'La insulina, liberada tras la comida, favorece la captación y el almacenamiento de glucosa y baja la glucemia. El glucagón, en ayuno, estimula la glucogenólisis y la gluconeogénesis hepáticas y la sube. Ambos mantienen la glucosa en un rango estrecho.',
    ['salud', 'endocrino', 'metabolismo'],
  ],
  [
    '¿Dónde se obtiene la mayor parte del ATP en la respiración celular aerobia?',
    'En la fosforilación oxidativa, acoplada a la cadena de transporte de electrones de la mitocondria. La glucólisis y el ciclo de Krebs producen poco ATP directo, pero generan NADH y FADH2. Sin oxígeno como aceptor final, la cadena se detiene y la célula depende de la fermentación láctica.',
    ['salud', 'metabolismo', 'atp'],
  ],
  [
    '¿Qué distingue la inmunidad innata de la adaptativa?',
    'La innata responde de inmediato con barreras, fagocitos e inflamación, sin memoria específica. La adaptativa, mediada por linfocitos B y T, es más lenta al principio, reconoce antígenos concretos y genera memoria. Ambas cooperan: la innata presenta antígenos y orienta la respuesta adaptativa.',
    ['salud', 'inmunologia'],
  ],
  [
    '¿Qué funciones distintas tienen los linfocitos B y T?',
    'Los B producen anticuerpos y pueden diferenciarse en células plasmáticas. Los T CD4 coordinan la respuesta; los T CD8 destruyen células infectadas o tumorales. Los anticuerpos actúan sobre patógenos extracelulares; los T citotóxicos, sobre el interior de la célula.',
    ['salud', 'inmunologia'],
  ],
  [
    '¿Por qué una vacuna protege frente a un encuentro posterior con el patógeno?',
    'Presenta antígenos sin causar la enfermedad completa y genera linfocitos de memoria. En un contacto real, la respuesta secundaria es más rápida e intensa. La protección puede ser individual o, si la cobertura es alta, reducir también la circulación del agente.',
    ['salud', 'inmunologia', 'vacunas'],
  ],
  [
    '¿Cuáles son los signos clásicos de la inflamación?',
    'Rubor, calor, tumor, dolor y, a menudo, pérdida de función. Reflejan vasodilatación, aumento de permeabilidad y llegada de leucocitos. Es una respuesta defensiva; si se cronifica, puede dañar el propio tejido.',
    ['salud', 'inmunologia', 'inflamacion'],
  ],
  [
    '¿Cómo se mantiene el pH sanguíneo en un rango estrecho?',
    'Los tampones químicos, sobre todo el sistema bicarbonato, amortiguan cambios inmediatos. El pulmón ajusta el CO2 en minutos; el riñón regula bicarbonato e hidrogeniones en horas o días. Una acidosis o alcalosis se clasifica según el origen respiratorio o metabólico.',
    ['salud', 'equilibrio-acido-base'],
  ],
  [
    '¿Qué diferencia hay entre hipoxia e hipoxemia?',
    'La hipoxemia es una presión parcial de oxígeno baja en sangre arterial. La hipoxia es un aporte insuficiente de oxígeno a los tejidos, que puede ocurrir incluso con oxemia normal, por anemia o por mala perfusión. No son sinónimos clínicos.',
    ['salud', 'respiratorio'],
  ],
  [
    '¿Qué mide la tasa metabólica basal?',
    'El gasto energético mínimo en reposo, ayunas y termoneutralidad, necesario para funciones vitales. Depende de masa magra, edad, sexo y estado hormonal. No incluye el coste de la actividad física ni de la digestión.',
    ['salud', 'metabolismo'],
  ],
  [
    '¿Cómo mantiene el cuerpo la temperatura central?',
    'El hipotálamo integra señales térmicas y activa respuestas: vasoconstricción y tiritona ante el frío; vasodilatación y sudoración ante el calor. La fiebre eleva el punto de ajuste, a diferencia de la hipertermia por fallo de disipación. Ambos cuadros no se tratan igual.',
    ['salud', 'termorregulacion'],
  ],
  [
    '¿Qué distingue el sueño REM del sueño no REM?',
    'En el no REM, sobre todo en ondas lentas, predominan la sincronización cortical y la recuperación física. En el REM hay atonía muscular, movimientos oculares rápidos y sueños vívidos. Ambos se alternan en ciclos de unos 90 minutos a lo largo de la noche.',
    ['salud', 'sueno'],
  ],
  [
    '¿Qué papel tiene el eje hipotálamo-hipófisis-suprarrenal en la respuesta al estrés?',
    'El hipotálamo libera CRH, la hipófisis ACTH y la corteza suprarrenal cortisol. El cortisol moviliza energía y modula la inflamación. Un exceso prolongado altera el sueño, el metabolismo y la inmunidad; el propio cortisol frena el eje por retroalimentación negativa.',
    ['salud', 'endocrino', 'estres'],
  ],
  [
    '¿Qué funciones cumple la microbiota intestinal?',
    'Participa en la digestión de fibras, sintetiza algunas vitaminas, compite con patógenos y dialoga con el sistema inmunitario. Su composición varía con la dieta, los antibióticos y la edad. No todo cambio microbiano es enfermedad, pero una disbiosis marcada se asocia a varios trastornos.',
    ['salud', 'microbiota'],
  ],
  [
    '¿Por qué un antibiótico no sirve contra un virus?',
    'Los antibióticos actúan sobre estructuras o procesos bacterianos, como la pared, los ribosomas 70S o enzimas propias. Los virus usan la maquinaria de la célula huésped y no tienen esas dianas. Usar antibióticos ante una infección vírica no aporta beneficio y selecciona resistencias.',
    ['salud', 'microbiologia', 'antibioticos'],
  ],
  [
    '¿Cómo favorece el mal uso de antibióticos la resistencia bacteriana?',
    'El fármaco elimina bacterias sensibles y deja ventaja a las resistentes, que se multiplican. Dosis incompletas, usos innecesarios y exposición ambiental aumentan esa presión selectiva. La resistencia puede transmitirse entre bacterias mediante plásmidos.',
    ['salud', 'microbiologia', 'resistencia'],
  ],
  [
    '¿Qué limitaciones tiene el índice de masa corporal como medida de salud?',
    'Relaciona peso y talla, pero no distingue masa grasa de masa muscular ni informa de la distribución de la grasa. Un deportista puede tener IMC alto sin exceso de adiposidad; una persona con IMC normal puede tener grasa visceral elevada. Es un cribado poblacional, no un diagnóstico individual.',
    ['salud', 'nutricion', 'imc'],
  ],
  [
    '¿Qué equilibrio describe la ley de Starling en el capilar?',
    'El intercambio de líquido depende de las presiones hidrostática y oncótica a ambos lados de la pared capilar. Si aumenta la presión hidrostática o baja la oncótica plasmática, sale más líquido al intersticio y puede aparecer edema. El sistema linfático drena el exceso que no se reabsorbe.',
    ['salud', 'cardiovascular', 'starling'],
  ],
  [
    '¿Qué es el periodo ventana en una prueba diagnóstica de infección?',
    'El intervalo entre el contagio y el momento en que la prueba puede detectar el marcador, sea antígeno, ácido nucleico o anticuerpo. Un resultado negativo durante ese periodo no excluye la infección. Por eso el momento de la prueba forma parte de su interpretación.',
    ['salud', 'diagnostico'],
  ],
];

const HISTORIA: readonly SeedCard[] = [
  [
    '¿Qué crisis de fondo hizo estallar la Revolución francesa en 1789?',
    'Una monarquía endeudada, un sistema fiscal desigual y una sociedad estamental en la que el Tercer Estado soportaba la carga sin poder político proporcional. La convocatoria de los Estados Generales abrió un conflicto de soberanía. La toma de la Bastilla convirtió esa crisis institucional en revolución.',
    ['historia', 'revolucion-francesa'],
  ],
  [
    '¿Qué proclamó la Declaración de Derechos del Hombre y del Ciudadano de 1789?',
    'Que los hombres nacen libres e iguales en derechos, y que la soberanía reside en la nación. Reconoció libertad, propiedad, seguridad y resistencia a la opresión, junto con la legalidad penal. Su universalismo convivió, en la práctica, con exclusiones de mujeres, esclavos y no propietarios.',
    ['historia', 'revolucion-francesa', 'derechos'],
  ],
  [
    '¿Qué importancia tuvo el Código Civil napoleónico de 1804?',
    'Unificó el derecho privado francés sobre la igualdad ante la ley, la propiedad y la libertad contractual. Exportado por las conquistas, influyó en muchos ordenamientos europeos y latinoamericanos. Conservó, sin embargo, una fuerte autoridad marital y paterna.',
    ['historia', 'napoleon', 'derecho'],
  ],
  [
    '¿Qué orden internacional buscó el Congreso de Viena de 1815?',
    'Restaurar el equilibrio entre las grandes potencias tras Napoleón y contener nuevas revoluciones. Redibujó fronteras y legitimó dinastías. No pudo congelar el liberalismo ni el nacionalismo, que reaparecieron en 1820, 1830 y 1848.',
    ['historia', 'viena', 'restauracion'],
  ],
  [
    '¿Por qué 1848 se llama la primavera de los pueblos?',
    'Porque una oleada de revoluciones liberales y nacionales recorrió Francia, los estados alemanes, Italia y el Imperio austriaco. Muchas fracasaron a corto plazo, pero dejaron constituciones, sufragio ampliado y una agenda nacionalista. Marx y Engels publicaron ese año el Manifiesto comunista.',
    ['historia', '1848', 'nacionalismo'],
  ],
  [
    '¿Qué diferencia el proceso de unificación alemana del italiano?',
    'Alemania se unificó bajo la hegemonía prusiana, con Bismarck y tres guerras entre 1864 y 1871. Italia combinó la iniciativa piamontesa de Cavour, la acción de Garibaldi y el contexto internacional. En ambos casos, el Estado nacional se construyó desde arriba más que por una revolución democrática plena.',
    ['historia', 'unificacion', 'siglo-xix'],
  ],
  [
    '¿Qué factores hicieron posible la Revolución Industrial en Gran Bretaña?',
    'Carbón y hierro accesibles, capital comercial, innovación técnica como la máquina de vapor, y una agricultura capaz de liberar mano de obra. El sistema fabril concentró producción y disciplina laboral. El crecimiento aumentó la riqueza agregada y, a la vez, la desigualdad y las condiciones urbanas extremas.',
    ['historia', 'revolucion-industrial'],
  ],
  [
    '¿Qué se entiende por cuestión social en el siglo XIX?',
    'El conjunto de problemas derivados de la industrialización: jornadas interminables, trabajo infantil, vivienda insalubre y ausencia de protección. Dio origen al movimiento obrero, al sindicalismo y a las primeras legislaciones sociales. No fue un efecto colateral menor, sino el conflicto central de las sociedades industriales.',
    ['historia', 'cuestion-social'],
  ],
  [
    '¿Qué causas combinó el imperialismo europeo de finales del XIX?',
    'Búsqueda de materias primas y mercados, rivalidad entre potencias, nacionalismo de prestigio y justificaciones raciales o civilizatorias. La superioridad militar y médica hizo posible ocupar territorios extensos con pocos efectivos. El resultado fue un reparto colonial que reordenó África y Asia.',
    ['historia', 'imperialismo'],
  ],
  [
    '¿Qué decidió la Conferencia de Berlín de 1884-1885?',
    'Fijó reglas europeas para la ocupación de África, como la ocupación efectiva, sin participación africana. Aceleró el reparto colonial. Las fronteras trazadas entonces, a menudo ajenas a realidades étnicas y políticas locales, condicionaron muchos conflictos posteriores.',
    ['historia', 'imperialismo', 'berlin'],
  ],
  [
    '¿Qué factores estructurales condujeron a la Primera Guerra Mundial?',
    'Alianzas rígidas, carrera armamentística, imperialismo y nacionalismos, sobre todo en los Balcanes. El atentado de Sarajevo fue el detonante, no la causa única. Los planes de movilización convirtieron una crisis regional en guerra general en pocas semanas.',
    ['historia', 'primera-guerra-mundial'],
  ],
  [
    '¿Por qué el frente occidental se estancó en una guerra de trincheras?',
    'La potencia de fuego defensiva, ametralladoras y artillería, superaba la capacidad ofensiva de la infantería. Los intentos de ruptura producían bajas enormes a cambio de avances mínimos. La guerra se volvió industrial y de desgaste.',
    ['historia', 'primera-guerra-mundial', 'trincheras'],
  ],
  [
    '¿Qué problemas dejó abiertos el Tratado de Versalles de 1919?',
    'Impuso a Alemania reparaciones, desarme y la cláusula de culpabilidad, y redibujó el mapa europeo. Creó la Sociedad de Naciones, pero Estados Unidos no se adhirió. El resentimiento alemán y las fronteras inestables alimentaron el revisionismo de entreguerras.',
    ['historia', 'versalles', 'entreguerras'],
  ],
  [
    '¿Qué diferencia hubo entre la revolución de febrero y la de octubre de 1917 en Rusia?',
    'Febrero derribó el zarismo e instauró un Gobierno provisional que mantuvo la guerra. Octubre llevó al poder a los bolcheviques, que prometieron paz, tierra y pan. La guerra civil posterior consolidó un régimen de partido único.',
    ['historia', 'revolucion-rusa'],
  ],
  [
    '¿Por qué el crack de 1929 se convirtió en Gran Depresión?',
    'El desplome bursátil se combinó con quiebras bancarias, contracción del crédito y caída de la demanda. El patrón oro y las políticas deflacionarias agravaron el desempleo. La crisis se internacionalizó y deslegitimó a las democracias liberales.',
    ['historia', 'gran-depresion'],
  ],
  [
    '¿Qué rasgos compartieron los fascismos de entreguerras?',
    'Nacionalismo extremo, culto al líder, partido único, violencia paramilitar y rechazo del liberalismo y del marxismo. El nazismo añadió un racismo biológico y un antisemitismo eliminacionista. No fueron meras reacciones conservadoras: buscaban una movilización total de la sociedad.',
    ['historia', 'fascismo'],
  ],
  [
    '¿Por qué la guerra civil española se internacionalizó?',
    'Alemania e Italia apoyaron a los sublevados; la URSS y las Brigadas Internacionales, a la República. Francia y Gran Bretaña optaron por la no intervención, que perjudicó sobre todo al gobierno legal. El conflicto se leyó como ensayo de la guerra europea que vendría.',
    ['historia', 'guerra-civil-espanola'],
  ],
  [
    '¿Qué desencadenó el inicio de la Segunda Guerra Mundial en Europa?',
    'La invasión alemana de Polonia el 1 de septiembre de 1939, tras el pacto germano-soviético. Gran Bretaña y Francia declararon la guerra a Alemania. El conflicto se globalizó en 1941 con la invasión de la URSS y el ataque a Pearl Harbor.',
    ['historia', 'segunda-guerra-mundial'],
  ],
  [
    '¿Qué fue el Holocausto?',
    'El genocidio sistemático de unos seis millones de judíos europeos por el régimen nazi y sus colaboradores, junto con el asesinato de otros grupos perseguidos. Pasó de la discriminación legal a los guetos, los fusilamientos masivos y los campos de exterminio. Es el crimen central de la guerra de aniquilación nazi.',
    ['historia', 'holocausto'],
  ],
  [
    '¿Qué novedad institucional introdujo la ONU en 1945?',
    'Un foro universal para mantener la paz, con una Asamblea General y un Consejo de Seguridad donde las grandes potencias tienen veto. A diferencia de la Sociedad de Naciones, nació con vocación de incluir a Estados Unidos y a la URSS. Su eficacia ha dependido siempre del acuerdo, o del bloqueo, entre esas potencias.',
    ['historia', 'onu'],
  ],
  [
    '¿Qué caracterizó la bipolaridad de la Guerra Fría?',
    'Dos bloques encabezados por Estados Unidos y la URSS, con sistemas económicos e ideológicos rivales y arsenales nucleares. No hubo guerra directa entre ambas superpotencias, pero sí conflictos periféricos, carreras armamentísticas y competencia tecnológica. La disuasión nuclear estabilizó el centro y desplazó la violencia a la periferia.',
    ['historia', 'guerra-fria'],
  ],
  [
    '¿Qué objetivos tuvo el Plan Marshall?',
    'Reconstruir las economías de Europa occidental, contener el avance comunista y abrir mercados a Estados Unidos. Condicionó la ayuda a la cooperación entre receptores. Contribuyó a la recuperación europea y a la división económica del continente.',
    ['historia', 'plan-marshall', 'guerra-fria'],
  ],
  [
    '¿Qué fueron la OTAN y el Pacto de Varsovia?',
    'La OTAN, creada en 1949, es una alianza militar occidental de defensa colectiva. El Pacto de Varsovia, de 1955, agrupó a la URSS y a sus aliados de Europa oriental. Ambos institucionalizaron la división militar de Europa hasta 1991.',
    ['historia', 'otan', 'guerra-fria'],
  ],
  [
    '¿Qué impulsó la descolonización después de 1945?',
    'El debilitamiento de las metrópolis, el auge de los nacionalismos, la presión de la ONU y el contexto de Guerra Fría. India se independizó en 1947; en África, el proceso se aceleró hacia 1960. La independencia política no siempre trajo soberanía económica ni estabilidad institucional.',
    ['historia', 'descolonizacion'],
  ],
  [
    '¿Por qué la crisis de los misiles de Cuba de 1962 fue un punto crítico?',
    'La URSS instaló misiles nucleares en Cuba y Estados Unidos respondió con un bloqueo naval. Durante trece días el riesgo de guerra nuclear fue explícito. La retirada soviética, a cambio de garantías y de la retirada posterior de misiles estadounidenses en Turquía, reforzó la necesidad de canales de comunicación directa.',
    ['historia', 'guerra-fria', 'cuba'],
  ],
  [
    '¿Qué tuvieron en común los movimientos de 1968?',
    'Protestas estudiantiles y sociales contra la guerra, el autoritarismo, la universidad tradicional y, en el Este, contra el socialismo soviético, como en la Primavera de Praga. No formaron un programa único. Dejaron una huella cultural duradera en derechos civiles, feminismo y crítica de la autoridad.',
    ['historia', '1968'],
  ],
  [
    '¿Qué efectos tuvo la crisis del petróleo de 1973?',
    'El embargo árabe y la subida de precios encarecieron la energía, dispararon la inflación y frenaron el crecimiento. Terminó la edad de oro del capitalismo de posguerra en Occidente. Impulsó políticas de ajuste, desempleo alto y una revisión del keynesianismo.',
    ['historia', 'crisis-petroleo'],
  ],
  [
    '¿Qué simbolizó la caída del muro de Berlín en 1989?',
    'El colapso del régimen de la RDA y, más ampliamente, de los sistemas comunistas de Europa oriental. Fue posible porque Gorbachov no intervino militarmente, a diferencia de 1953, 1956 o 1968. Abrió el camino a la reunificación alemana y al fin de la Guerra Fría.',
    ['historia', 'muro-berlin', '1989'],
  ],
  [
    '¿Qué significó la disolución de la URSS en 1991?',
    'El fin del Estado soviético y el surgimiento de quince repúblicas independientes, con Rusia como sucesora principal. Cerró la bipolaridad y dejó a Estados Unidos como única superpotencia. También abrió conflictos de sucesión, crisis económicas y una transición desigual hacia economías de mercado.',
    ['historia', 'urss', '1991'],
  ],
  [
    '¿Qué hitos marcan la construcción europea desde 1951?',
    'La CECA, los Tratados de Roma, el mercado único y el Tratado de Maastricht, que creó la Unión Europea y preparó el euro. El proyecto combinó integración económica y reconciliación política tras las guerras mundiales. Las ampliaciones posteriores extendieron ese marco hacia el sur y el este.',
    ['historia', 'union-europea'],
  ],
  [
    '¿Qué cambió en la política internacional tras los atentados del 11 de septiembre de 2001?',
    'Estados Unidos declaró una guerra global contra el terrorismo, invadió Afganistán y, en 2003, Irak. Se reforzaron políticas de seguridad, vigilancia y cooperación antiterrorista. El debate sobre legalidad internacional, derechos y ocupación marcó la década siguiente.',
    ['historia', '11-s'],
  ],
  [
    '¿Qué rasgos definen la globalización contemporánea?',
    'Integración de mercados de bienes, capital y, en menor medida, trabajo; cadenas de valor transnacionales; y circulación acelerada de información. Ha reducido pobreza extrema en algunos países y aumentado interdependencia y desigualdades dentro de otros. Las crisis financieras y las pandemias muestran que esa interdependencia también transmite riesgos.',
    ['historia', 'globalizacion'],
  ],
];

const MICRO: readonly SeedCard[] = [
  [
    '¿Por qué la escasez es el punto de partida de la economía?',
    'Porque los recursos son limitados y los deseos no. Toda sociedad debe decidir qué producir, cómo y para quién. Sin escasez no habría costes de oportunidad ni necesidad de asignar.',
    ['economia', 'escasez'],
  ],
  [
    '¿Qué es el coste de oportunidad?',
    'El valor de la mejor alternativa a la que se renuncia al elegir. No coincide necesariamente con el gasto monetario: estudiar una hora cuesta también el ocio o el salario a los que se renuncia. Las decisiones racionales comparan beneficios con ese coste, no solo con el precio explícito.',
    ['economia', 'coste-oportunidad'],
  ],
  [
    '¿Qué representa la frontera de posibilidades de producción?',
    'Las combinaciones máximas de dos bienes que una economía puede producir con sus recursos y tecnología. Un punto interior es ineficiente; uno exterior, inalcanzable por ahora. El coste de oportunidad aparece como la pendiente de la frontera.',
    ['economia', 'fpp'],
  ],
  [
    '¿Qué afirma el principio de la ventaja comparativa?',
    'Que conviene especializarse en aquello en lo que el coste de oportunidad es menor, aunque se sea peor en términos absolutos. El comercio puede beneficiar a ambas partes incluso si una es más productiva en todo. La ventaja absoluta no es condición necesaria para el intercambio.',
    ['economia', 'comercio', 'ricardo'],
  ],
  [
    '¿Qué significa que la demanda se formule ceteris paribus?',
    'Que se estudia la relación entre precio y cantidad demandada manteniendo constantes renta, gustos, precios de otros bienes y expectativas. Si cambia uno de esos factores, se desplaza toda la curva. Un movimiento a lo largo de la curva no es lo mismo que un desplazamiento.',
    ['economia', 'demanda'],
  ],
  [
    '¿Qué factores desplazan la curva de oferta?',
    'Los costes de los factores, la tecnología, los impuestos o subvenciones, el número de oferentes y las expectativas. Un cambio del precio del propio bien mueve la cantidad ofrecida a lo largo de la curva. Confundir ambos movimientos lleva a diagnósticos erróneos de mercado.',
    ['economia', 'oferta'],
  ],
  [
    '¿Qué ocurre en el equilibrio de un mercado competitivo?',
    'El precio iguala la cantidad demandada y la ofrecida. Por encima de ese precio hay exceso de oferta; por debajo, exceso de demanda. El equilibrio no es un juicio moral: solo describe dónde se vacía el mercado bajo los supuestos del modelo.',
    ['economia', 'equilibrio'],
  ],
  [
    '¿Qué mide la elasticidad precio de la demanda?',
    'El cambio porcentual de la cantidad demandada ante un cambio porcentual del precio. Si es mayor que uno en valor absoluto, la demanda es elástica; si es menor, inelástica. De ella depende si una subida de precio aumenta o reduce el ingreso total.',
    ['economia', 'elasticidad'],
  ],
  [
    '¿Qué distingue un bien normal de un bien inferior?',
    'En el bien normal, la demanda aumenta cuando sube la renta: la elasticidad renta es positiva. En el inferior, la demanda disminuye: la elasticidad renta es negativa. Un mismo bien puede ser normal en un tramo de renta e inferior en otro.',
    ['economia', 'elasticidad', 'renta'],
  ],
  [
    '¿Qué indica la elasticidad cruzada de la demanda?',
    'Cómo cambia la demanda de un bien cuando varía el precio de otro. Si es positiva, los bienes son sustitutivos; si es negativa, complementarios. Sirve para anticipar el efecto de un impuesto o de una innovación sobre mercados relacionados.',
    ['economia', 'elasticidad'],
  ],
  [
    '¿Qué son el excedente del consumidor y el del productor?',
    'El del consumidor es la diferencia entre lo que estaría dispuesto a pagar y lo que paga. El del productor es la diferencia entre el precio recibido y el mínimo al que vendería. En competencia, su suma mide el bienestar generado por el intercambio.',
    ['economia', 'excedente'],
  ],
  [
    '¿Qué efectos tiene un precio máximo por debajo del equilibrio?',
    'Genera escasez: la cantidad demandada supera a la ofrecida. Aparecen colas, racionamiento o mercados negros. Un precio mínimo por encima del equilibrio, como un salario mínimo vinculante, genera el exceso contrario: oferta mayor que demanda.',
    ['economia', 'intervencion', 'precios'],
  ],
  [
    '¿De qué depende la incidencia de un impuesto?',
    'De las elasticidades relativas de oferta y demanda, no de quién lo ingresa formalmente. El lado más inelástico soporta una parte mayor de la carga. El impuesto crea además una pérdida irrecuperable de eficiencia, porque desaparecen intercambios que antes eran mutuamente beneficiosos.',
    ['economia', 'impuestos', 'incidencia'],
  ],
  [
    '¿Qué afirma la ley de la utilidad marginal decreciente?',
    'Que, a partir de cierto punto, cada unidad adicional de un bien aporta menos satisfacción que la anterior. Explica por qué la disposición a pagar suele caer con la cantidad. No implica que la utilidad total disminuya, solo que crece cada vez menos.',
    ['economia', 'utilidad'],
  ],
  [
    '¿Qué condición cumple el óptimo del consumidor con dos bienes?',
    'Que la relación de utilidades marginales iguale la relación de precios, o que la relación marginal de sustitución iguale el precio relativo. Si un bien da más utilidad por euro que el otro, conviene reasignar gasto. El óptimo está en la tangencia entre la restricción presupuestaria y una curva de indiferencia.',
    ['economia', 'consumidor'],
  ],
  [
    '¿Por qué una empresa competitiva produce donde el precio iguala el coste marginal?',
    'Porque es precio-aceptante: cada unidad adicional ingresa exactamente el precio de mercado. Si el precio supera el coste marginal, producir una unidad más aumenta el beneficio; si es menor, lo reduce. A corto plazo, solo produce si cubre al menos los costes variables.',
    ['economia', 'competencia', 'coste-marginal'],
  ],
  [
    '¿Qué diferencia hay entre coste marginal y coste medio?',
    'El marginal es el coste de producir una unidad más. El medio es el coste total dividido por la cantidad. El marginal corta al medio en su mínimo: si está por debajo, el medio baja; si está por encima, el medio sube.',
    ['economia', 'costes'],
  ],
  [
    '¿Por qué el monopolio genera pérdida de eficiencia?',
    'Porque produce menos y cobra más que en competencia. Algunas unidades cuyo beneficio social supera el coste dejan de intercambiarse. Esa pérdida irrecuperable es el triángulo de ineficiencia, distinto de la mera transferencia del consumidor al monopolista.',
    ['economia', 'monopolio'],
  ],
  [
    '¿Qué necesita un monopolista para discriminar precios?',
    'Poder de mercado, capacidad de segmentar compradores y dificultad de reventa entre ellos. Cobra más a quien tiene demanda menos elástica. La discriminación puede aumentar la cantidad vendida, pero transfiere excedente del consumidor al productor.',
    ['economia', 'monopolio', 'discriminacion'],
  ],
  [
    '¿Qué caracteriza a un oligopolio?',
    'Pocas empresas, de modo que las decisiones de cada una afectan a las demás. El resultado depende de si compiten en precios o en cantidades, y de si pueden coludir. El dilema del prisionero ilustra por qué un cártel es inestable: cada miembro tiene incentivo a desviarse.',
    ['economia', 'oligopolio'],
  ],
  [
    '¿Qué muestra el dilema del prisionero?',
    'Que dos agentes racionales pueden elegir una estrategia dominante que deja a ambos peor que si cooperaran. El equilibrio de Nash no es necesariamente eficiente. En oligopolio, eso explica guerras de precios aunque todos preferirían precios altos.',
    ['economia', 'teoria-juegos'],
  ],
  [
    '¿Qué es una externalidad negativa?',
    'Un coste impuesto a terceros que no se refleja en el precio de mercado. La contaminación es el ejemplo clásico. El mercado produce entonces más de lo socialmente óptimo, porque el productor no internaliza ese coste.',
    ['economia', 'externalidades'],
  ],
  [
    '¿Cómo corrige un impuesto pigouviano una externalidad negativa?',
    'Grava la actividad por un importe igual al daño marginal externo. Así, el coste privado se acerca al coste social y la cantidad se reduce hacia el óptimo. Su dificultad práctica es medir con precisión ese daño marginal.',
    ['economia', 'pigou', 'externalidades'],
  ],
  [
    '¿Qué hace que un bien sea público en sentido económico?',
    'Que no es rival ni excluible: el consumo de uno no reduce el de otro, y no se puede impedir el acceso. La defensa nacional es el ejemplo habitual. El mercado tiende a infraproducirlos por el problema del polizón.',
    ['economia', 'bienes-publicos'],
  ],
  [
    '¿En qué consiste la tragedia de los comunes?',
    'Un recurso rival y no excluible, como un pastizal abierto, se sobreexplota porque cada usuario captura el beneficio y comparte el coste. Sin derechos de propiedad, normas o regulación, el incentivo individual destruye el recurso. No es un argumento contra toda propiedad común, sino contra el acceso abierto sin reglas.',
    ['economia', 'comunes'],
  ],
  [
    '¿Qué es la selección adversa?',
    'Un problema de información asimétrica previo al contrato: quien tiene más información sobre su riesgo es más propenso a aceptar. En seguros, los de mayor riesgo compran más cobertura. El mercado puede adelgazarse o incluso desaparecer si los buenos riesgos se retiran.',
    ['economia', 'informacion', 'akerlof'],
  ],
  [
    '¿Qué es el riesgo moral?',
    'Un cambio de conducta después de firmar el contrato, cuando una parte no soporta todo el coste de sus actos. Un asegurado puede volverse menos cuidadoso; un directivo, asumir más riesgo si las pérdidas las pagan otros. Se mitiga con franquicias, incentivos y supervisión, nunca del todo.',
    ['economia', 'informacion', 'riesgo-moral'],
  ],
  [
    '¿Qué son los rendimientos de escala?',
    'Describen cómo cambia la producción cuando todos los factores se multiplican por igual. Si la producción crece más que proporcionalmente, hay rendimientos crecientes; si menos, decrecientes. No deben confundirse con los rendimientos decrecientes de un solo factor a corto plazo.',
    ['economia', 'produccion'],
  ],
  [
    '¿Por qué un coste hundido no debe influir en una decisión futura?',
    'Porque ya no se puede recuperar, elija lo que se elija. Seguir un proyecto solo porque «ya se ha invertido mucho» confunde coste pasado con coste de oportunidad. Lo racional es comparar costes y beneficios incrementales desde ahora.',
    ['economia', 'costes-hundidos'],
  ],
  [
    '¿Qué significa que una asignación sea eficiente en el sentido de Pareto?',
    'Que no se puede mejorar a nadie sin empeorar a otro. Puede haber muchas asignaciones eficientes con distribuciones muy distintas. La eficiencia de Pareto no dice nada, por sí sola, sobre la justicia de esa distribución.',
    ['economia', 'pareto'],
  ],
  [
    '¿Qué se entiende por fallo de mercado?',
    'Una situación en la que el equilibrio competitivo no es eficiente: poder de mercado, externalidades, bienes públicos o información asimétrica. El fallo justifica analizar una intervención, no garantiza que cualquier intervención mejore el resultado. También existen fallos del Estado.',
    ['economia', 'fallo-mercado'],
  ],
  [
    '¿Qué representan una isocuanta y una isocoste?',
    'La isocuanta une combinaciones de factores que producen la misma cantidad. La isocoste une combinaciones que cuestan lo mismo. La empresa minimiza costes donde ambas son tangentes: la relación marginal de sustitución técnica iguala la relación de precios de los factores.',
    ['economia', 'produccion', 'isocuanta'],
  ],
];

const BIOLOGIA: readonly SeedCard[] = [
  [
    '¿Qué afirma la teoría celular?',
    'Que todos los seres vivos están formados por células, que la célula es la unidad estructural y funcional de la vida, y que toda célula procede de otra célula. Schleiden, Schwann y Virchow formularon esas tesis en el siglo XIX. La teoría unifica la biología por debajo de la diversidad de organismos.',
    ['biologia', 'celula'],
  ],
  [
    '¿Qué distingue a una célula procariota de una eucariota?',
    'La procariota carece de núcleo y de orgánulos membranosos; su ADN está en el nucleoide. La eucariota tiene núcleo, sistema de endomembranas y, en general, mayor tamaño y compartimentación. Bacterias y arqueas son procariotas; animales, plantas, hongos y protistas son eucariotas.',
    ['biologia', 'celula'],
  ],
  [
    '¿Qué describe el modelo de mosaico fluido?',
    'La membrana es una bicapa de fosfolípidos con proteínas insertadas o asociadas, y ambos componentes pueden desplazarse lateralmente. El colesterol modula la fluidez en células animales. La fluidez permite el tráfico de vesículas y la movilidad de receptores.',
    ['biologia', 'membrana'],
  ],
  [
    '¿Qué diferencia hay entre transporte pasivo y activo a través de la membrana?',
    'El pasivo sigue el gradiente y no consume energía metabólica directa: difusión simple, facilitada u ósmosis. El activo mueve sustancias contra gradiente y requiere energía, a menudo ATP, como en la bomba sodio-potasio. El activo mantiene las diferencias iónicas de las que depende el potencial de membrana.',
    ['biologia', 'membrana', 'transporte'],
  ],
  [
    '¿Qué es la ósmosis?',
    'El movimiento neto de agua a través de una membrana semipermeable hacia el lado de mayor concentración de solutos. En una solución hipertónica, la célula animal pierde agua; en una hipotónica, la gana. La pared celular vegetal limita la lisis y genera turgencia.',
    ['biologia', 'membrana', 'osmosis'],
  ],
  [
    '¿Qué relación hay entre cromatina, cromosoma y núcleo?',
    'El núcleo alberga el genoma eucariota. La cromatina es el ADN asociado a histonas y otras proteínas; durante la mitosis se condensa en cromosomas visibles. El grado de compactación regula qué genes pueden transcribirse.',
    ['biologia', 'nucleo', 'cromatina'],
  ],
  [
    '¿Cuál es la función del ribosoma?',
    'Traducir el ARN mensajero en una cadena polipeptídica. Está formado por ARN ribosómico y proteínas, con una subunidad mayor y otra menor. Los ribosomas libres sintetizan sobre todo proteínas citosólicas; los unidos al retículo rugoso, proteínas de secreción o de membrana.',
    ['biologia', 'ribosoma', 'traduccion'],
  ],
  [
    '¿Qué diferencia al retículo endoplasmático rugoso del liso?',
    'El rugoso lleva ribosomas y participa en la síntesis y plegamiento de proteínas de la vía secretora. El liso carece de ribosomas y se ocupa de lípidos, detoxificación y almacenamiento de calcio. Ambos forman una red continua de membranas.',
    ['biologia', 'reticulo'],
  ],
  [
    '¿Qué hace el aparato de Golgi?',
    'Modifica, clasifica y empaqueta proteínas y lípidos procedentes del retículo. Añade o remodela oligosacáridos y dirige cada carga a lisosomas, membrana o secreción. Es un orgánulo polar: la cara cis recibe y la trans exporta.',
    ['biologia', 'golgi'],
  ],
  [
    '¿Cuál es la función del lisosoma?',
    'Degradar macromoléculas, orgánulos dañados y material captado por endocitosis, gracias a hidrolasas ácidas. El pH interno bajo activa esas enzimas y protege al citosol si hay una fuga menor. Defectos lisosomales causan enfermedades de depósito.',
    ['biologia', 'lisosoma'],
  ],
  [
    '¿Por qué la mitocondria tiene ADN propio?',
    'Por su origen endosimbiótico: desciende de una bacteria incorporada por una célula ancestral. Conserva un genoma circular y ribosomas de tipo bacteriano, aunque la mayoría de sus proteínas las codifica ya el núcleo. Produce la mayor parte del ATP aerobio.',
    ['biologia', 'mitocondria'],
  ],
  [
    '¿Qué ocurre en el cloroplasto?',
    'La fotosíntesis: en los tilacoides se captan fotones y se genera ATP y NADPH; en el estroma, el ciclo de Calvin fija CO2 en azúcares. También tiene origen endosimbiótico y ADN propio. Solo está presente en plantas y algas.',
    ['biologia', 'cloroplasto', 'fotosintesis'],
  ],
  [
    '¿Qué componentes forman el citoesqueleto y qué hacen?',
    'Microfilamentos de actina, filamentos intermedios y microtúbulos de tubulina. Dan forma, organizan orgánulos, permiten el movimiento y separan cromosomas en la mitosis. No es un andamio estático: se polimeriza y despolimeriza de forma regulada.',
    ['biologia', 'citoesqueleto'],
  ],
  [
    '¿Qué ocurre en cada fase de la mitosis?',
    'En profase se condensan los cromosomas y se forma el huso; en metafase se alinean en el ecuador; en anafase se separan las cromátidas hermanas; en telofase se rehacen los núcleos. La citocinesis divide el citoplasma. El resultado son dos células hijas con el mismo número cromosómico.',
    ['biologia', 'mitosis'],
  ],
  [
    '¿Qué aporta la meiosis que no aporta la mitosis?',
    'Reduce el número de cromosomas a la mitad y genera diversidad por recombinación y segregación independiente. En la meiosis I se separan homólogos; en la II, cromátidas. Sin meiosis, la fecundación duplicaría el genoma en cada generación.',
    ['biologia', 'meiosis'],
  ],
  [
    '¿Para qué sirven los puntos de control del ciclo celular?',
    'Comprueban que el ADN esté íntegro, que la replicación haya terminado y que los cromosomas estén bien unidos al huso. Si algo falla, el ciclo se detiene o la célula entra en apoptosis. La pérdida de esos controles es un rasgo frecuente de las células tumorales.',
    ['biologia', 'ciclo-celular'],
  ],
  [
    '¿Qué significa que la replicación del ADN sea semiconservativa?',
    'Que cada molécula hija conserva una hebra parental y sintetiza la otra de nuevo. Meselson y Stahl lo demostraron con isótopos de nitrógeno. La ADN polimerasa añade nucleótidos en sentido 5 a 3 y necesita un cebador.',
    ['biologia', 'adn', 'replicacion'],
  ],
  [
    '¿Qué es la transcripción?',
    'La síntesis de ARN a partir de una hebra molde de ADN, catalizada por la ARN polimerasa. En eucariotas, el transcrito primario se procesa: se añade caperuza, se poliadenila y se eliminan intrones. El resultado útil para fabricar proteína es el ARNm maduro.',
    ['biologia', 'transcripcion'],
  ],
  [
    '¿Por qué se dice que el código genético es degenerado?',
    'Porque hay 64 codones y solo 20 aminoácidos más las señales de parada, de modo que varios codones pueden codificar el mismo aminoácido. Esa redundancia amortigua algunas mutaciones puntuales. El código es casi universal, con pocas excepciones en mitocondrias y algunos protistas.',
    ['biologia', 'codigo-genetico'],
  ],
  [
    '¿Qué papeles tienen el ARNm, el ARNt y el ribosoma en la traducción?',
    'El ARNm aporta la secuencia de codones. El ARNt lleva el aminoácido correspondiente y reconoce el codón con su anticodón. El ribosoma cataliza el enlace peptídico y avanza codón a codón hasta un codón de terminación.',
    ['biologia', 'traduccion'],
  ],
  [
    '¿Cómo acelera una enzima una reacción?',
    'Baja la energía de activación estabilizando el estado de transición, sin alterar el equilibrio termodinámico. El sitio activo reconoce el sustrato con alta especificidad. La enzima no se consume: al final de la reacción queda disponible de nuevo.',
    ['biologia', 'enzimas'],
  ],
  [
    '¿Qué distingue la inhibición enzimática competitiva de la no competitiva?',
    'En la competitiva, el inhibidor se une al sitio activo y puede desplazarse aumentando el sustrato: sube la Km aparente y la Vmax no cambia. En la no competitiva pura, el inhibidor se une a otro sitio: baja la Vmax y la Km no cambia. Esa diferencia se ve en una representación de Lineweaver-Burk.',
    ['biologia', 'enzimas', 'inhibicion'],
  ],
  [
    '¿Por qué el ATP es la moneda energética de la célula?',
    'Su hidrólisis libera energía libre suficiente para acoplarse a reacciones desfavorables. No almacena energía a largo plazo: se regenera continuamente a partir de ADP y fosfato. Otras moléculas, como NADH, transportan electrones, pero el ATP es el intermediario inmediato de muchos trabajos celulares.',
    ['biologia', 'atp'],
  ],
  [
    '¿Dónde ocurre la glucólisis y qué produce?',
    'En el citosol. Convierte una glucosa en dos piruvatos, con ganancia neta de dos ATP y dos NADH. No requiere oxígeno. En anaerobiosis, el piruvato se reduce a lactato para regenerar NAD+ y permitir que la glucólisis continúe.',
    ['biologia', 'glucolisis'],
  ],
  [
    '¿Qué función tiene el ciclo de Krebs?',
    'Oxidar el acetilo procedente del piruvato o de ácidos grasos, generando NADH, FADH2, GTP o ATP y CO2. Ocurre en la matriz mitocondrial. No produce mucho ATP directo: su importancia es cargar coenzimas que alimentan la cadena respiratoria.',
    ['biologia', 'krebs'],
  ],
  [
    '¿Cómo se acopla la cadena de transporte de electrones a la síntesis de ATP?',
    'Los electrones del NADH y el FADH2 recorren complejos de la membrana interna mitocondrial hasta el oxígeno. Ese flujo bombea protones y crea un gradiente. La ATP sintasa usa el retorno de protones para fosforilar ADP: es la hipótesis quimiosmótica de Mitchell.',
    ['biologia', 'fosforilacion-oxidativa'],
  ],
  [
    '¿Qué etapas tiene una vía típica de señalización celular?',
    'Recepción de un ligando por un receptor, transducción de la señal mediante segundos mensajeros o cascadas de quinasas, y respuesta: cambio enzimático, de expresión génica o de citoesqueleto. La misma señal puede producir respuestas distintas según el tipo celular. La terminación de la señal es tan importante como su inicio.',
    ['biologia', 'senalizacion'],
  ],
  [
    '¿Qué diferencia hay entre apoptosis y necrosis?',
    'La apoptosis es una muerte programada, ordenada, con fragmentación controlada y sin inflamación intensa. La necrosis suele seguir a un daño agudo, rompe la membrana y vierte contenido al entorno, provocando inflamación. La apoptosis elimina células sobrantes o peligrosas sin dañar el tejido vecino.',
    ['biologia', 'apoptosis'],
  ],
  [
    '¿Qué tipos de uniones mantienen unidas las células de un epitelio?',
    'Las uniones estrechas sellan el espacio intercelular; las adherentes y los desmosomas anclan el citoesqueleto y dan resistencia mecánica; las uniones comunicantes permiten el paso de iones y pequeñas moléculas. Cada tipo resuelve un problema distinto: barrera, cohesión o comunicación.',
    ['biologia', 'uniones-celulares'],
  ],
  [
    '¿Qué funciones cumple la matriz extracelular?',
    'Sostiene los tejidos, orienta la migración celular y presenta señales. Está formada por proteínas como colágeno y elastina, y por proteoglicanos. Las integrinas conectan la matriz con el citoesqueleto y transmiten información mecánica.',
    ['biologia', 'matriz-extracelular'],
  ],
  [
    '¿Qué diferencia hay entre fagocitosis, pinocitosis y endocitosis mediada por receptor?',
    'La fagocitosis ingiere partículas grandes, como bacterias. La pinocitosis toma líquido y solutos de forma más inespecífica. La mediada por receptor concentra ligandos concretos en fosas recubiertas de clatrina. Las tres internalizan membrana y material hacia el sistema endosomal.',
    ['biologia', 'endocitosis'],
  ],
  [
    '¿Qué permite la PCR?',
    'Amplificar de forma exponencial un fragmento de ADN usando cebadores, nucleótidos y una polimerasa termoestable. Cada ciclo desnaturaliza, hibrida cebadores y extiende. En pocas horas se obtienen millones de copias a partir de una cantidad mínima de molde.',
    ['biologia', 'pcr', 'biologia-molecular'],
  ],
];

const DERECHO: readonly SeedCard[] = [
  [
    '¿Qué diferencia hay entre constitución en sentido material y en sentido formal?',
    'En sentido material, es el conjunto de normas que organizan el poder y reconocen derechos, estén o no en un texto único. En sentido formal, es el documento solemne aprobado por un procedimiento especial. Un Estado puede tener constitución material sin un código formal único, como el Reino Unido.',
    ['derecho', 'constitucional'],
  ],
  [
    '¿Qué es el poder constituyente?',
    'El poder originario de crear o sustituir una constitución. Se distingue de los poderes constituidos, que actúan dentro del marco ya establecido. En las democracias contemporáneas se ejerce, en principio, por el pueblo o por una asamblea que lo representa, no por un órgano ordinario.',
    ['derecho', 'poder-constituyente'],
  ],
  [
    '¿Qué exige el Estado de derecho?',
    'Que el poder esté sometido a normas jurídicas, con separación de funciones, legalidad de la administración y garantía de derechos. No basta con que existan leyes: esas leyes deben limitar también a quien gobierna. El constitucionalismo añade que la propia constitución es norma suprema.',
    ['derecho', 'estado-de-derecho'],
  ],
  [
    '¿Qué pretende la separación de poderes?',
    'Evitar la concentración del poder legislativo, ejecutivo y judicial en las mismas manos. Montesquieu la formuló como garantía de la libertad. En los sistemas parlamentarios la separación es flexible: el gobierno sale del parlamento y responde ante él.',
    ['derecho', 'separacion-poderes'],
  ],
  [
    '¿Qué hace rígida a una constitución?',
    'Que su reforma exige un procedimiento más gravoso que el de la ley ordinaria: mayorías cualificadas, referéndum o disolución de cámaras. La rigidez protege la supremacía constitucional frente a mayorías coyunturales. Una constitución flexible puede modificarse por ley ordinaria.',
    ['derecho', 'rigidez-constitucional'],
  ],
  [
    '¿Qué modelos clásicos de control de constitucionalidad existen?',
    'El modelo difuso, de origen estadounidense, permite a cualquier juez inaplicar una ley inconstitucional. El modelo concentrado, kelseniano, reserva esa declaración a un tribunal constitucional. España combina un tribunal concentrado con la cuestión de inconstitucionalidad que pueden plantear los jueces.',
    ['derecho', 'control-constitucional'],
  ],
  [
    '¿Qué diferencia hay entre derechos humanos y derechos fundamentales?',
    'Los derechos humanos se predican en el plano moral o internacional, con vocación universal. Los fundamentales son los reconocidos y garantizados por un ordenamiento constitucional concreto. Un derecho puede ser humano y, sin embargo, no estar plenamente positivado; o estar positivado con un alcance distinto al del tratado internacional.',
    ['derecho', 'derechos-fundamentales'],
  ],
  [
    '¿Qué significa la eficacia vertical y horizontal de los derechos fundamentales?',
    'La vertical opera frente a los poderes públicos. La horizontal, o Drittwirkung, plantea su proyección en relaciones entre particulares. No todos los derechos se aplican igual entre privados, pero tampoco quedan confinados al Estado.',
    ['derecho', 'derechos-fundamentales'],
  ],
  [
    '¿Qué pasos tiene el principio de proporcionalidad?',
    'Idoneidad: la medida debe servir al fin. Necesidad: no debe haber una alternativa menos restrictiva igual de eficaz. Proporcionalidad en sentido estricto: el sacrificio del derecho no puede ser excesivo respecto del beneficio. Es el test habitual para limitar derechos fundamentales.',
    ['derecho', 'proporcionalidad'],
  ],
  [
    '¿Qué implica la reserva de ley?',
    'Que ciertas materias, en especial la limitación de derechos, solo pueden regularse por norma con rango de ley, no por reglamento. El reglamento puede desarrollar, pero no innovar en lo reservado. En España, el artículo 53.1 de la Constitución formula esa garantía para los derechos del capítulo segundo.',
    ['derecho', 'reserva-de-ley'],
  ],
  [
    '¿Qué proclama el artículo 1.1 de la Constitución española de 1978?',
    'Que España se constituye en un Estado social y democrático de Derecho, que propugna como valores superiores la libertad, la justicia, la igualdad y el pluralismo político. El Estado social añade a la legalidad un mandato de intervención para hacer reales esas condiciones. No es solo una fórmula retórica: orienta la interpretación del resto del texto.',
    ['derecho', 'constitucion-1978'],
  ],
  [
    '¿Qué caracteriza a la monarquía parlamentaria española?',
    'El rey es jefe del Estado, pero no dirige la política: reina y no gobierna. El presidente del Gobierno es investido por el Congreso y responde políticamente ante él. Los actos del rey están refrendados, salvo excepciones tasadas.',
    ['derecho', 'monarquia', 'constitucion-1978'],
  ],
  [
    '¿Por qué las Cortes Generales son bicamerales?',
    'El Congreso de los Diputados representa a la ciudadanía y tiene la primacía en la investidura, la moción de censura y el procedimiento legislativo. El Senado es la cámara de representación territorial. El bicameralismo busca un segundo examen de las leyes y una voz de los territorios.',
    ['derecho', 'cortes', 'constitucion-1978'],
  ],
  [
    '¿En qué consiste la moción de censura constructiva?',
    'El Congreso solo puede destituir al Gobierno si al mismo tiempo propone un candidato a la presidencia. Así se evita derribar un ejecutivo sin alternativa. Es un mecanismo de racionalización parlamentaria tomado del modelo alemán.',
    ['derecho', 'mocion-censura'],
  ],
  [
    '¿Qué diferencia al Tribunal Constitucional del Tribunal Supremo?',
    'El Supremo es el órgano jurisdiccional superior en todos los órdenes, salvo lo dispuesto en garantías constitucionales. El Constitucional no forma parte del poder judicial: interpreta la Constitución, controla leyes y resuelve amparos. Una sentencia del Supremo puede ser revisada en amparo si vulnera derechos fundamentales.',
    ['derecho', 'tribunal-constitucional'],
  ],
  [
    '¿Qué protege el recurso de amparo?',
    'Los derechos fundamentales de la sección primera del capítulo segundo del título I, más la objeción de conciencia del artículo 30, frente a vulneraciones de poderes públicos. Exige, en general, haber agotado la vía judicial previa. No es una tercera instancia para revisar cualquier error de legalidad ordinaria.',
    ['derecho', 'amparo'],
  ],
  [
    '¿Qué diferencia hay entre los procedimientos de reforma de los artículos 167 y 168 de la Constitución?',
    'El 167 es el procedimiento ordinario, con mayorías de tres quintos y posible referéndum. El 168, más agravado, se aplica al título preliminar, a derechos fundamentales de la sección primera y a la Corona: exige dos tercios, disolución, nuevas Cortes y referéndum obligatorio. La Constitución es rígida, pero no inmodificable.',
    ['derecho', 'reforma-constitucional'],
  ],
  [
    '¿Qué principio organiza el Estado autonómico?',
    'La Constitución reconoce el derecho a la autonomía de nacionalidades y regiones, dentro de la unidad de la nación española. Las comunidades autónomas asumen competencias mediante estatutos, que son normas institucionales básicas. El Estado conserva las competencias exclusivas del artículo 149.',
    ['derecho', 'autonomias'],
  ],
  [
    '¿Qué protección especial tienen los derechos de la sección primera del capítulo segundo?',
    'Vinculan a todos los poderes públicos, solo pueden regularse por ley que respete su contenido esencial, gozan de un procedimiento preferente y sumario ante los tribunales ordinarios y pueden llegar al amparo constitucional. Incluyen, entre otros, la vida, la libertad, la igualdad, la intimidad y la tutela judicial. Los principios rectores del capítulo tercero tienen un régimen de garantía más débil.',
    ['derecho', 'derechos-fundamentales', 'constitucion-1978'],
  ],
  [
    '¿Cómo se relacionan libertad e igualdad en el constitucionalismo?',
    'La libertad protege esferas de autonomía frente a interferencias; la igualdad exige tratar de modo igual lo que es igual y permite diferencias justificadas. La igualdad formal prohíbe discriminaciones; la material, del artículo 9.2, manda remover obstáculos para que libertad e igualdad sean reales. Un derecho sin condiciones materiales puede quedar vacío.',
    ['derecho', 'igualdad', 'libertad'],
  ],
  [
    '¿Qué exige el sufragio para ser democrático?',
    'Que sea universal, libre, igual, directo y secreto. Universal significa que no se excluye por renta, sexo o capacidad, salvo límites tasados. El voto igual impide ponderar el sufragio por estatus; el secreto protege frente a coacciones.',
    ['derecho', 'sufragio'],
  ],
  [
    '¿Qué función atribuye el artículo 6 de la Constitución a los partidos políticos?',
    'Expresan el pluralismo político, concurren a la formación y manifestación de la voluntad popular y son instrumento fundamental de participación. Su creación y actividad son libres dentro del respeto a la Constitución y a la ley. Su estructura interna y funcionamiento deben ser democráticos.',
    ['derecho', 'partidos', 'constitucion-1978'],
  ],
  [
    '¿Cuáles son funciones constitucionales del rey en España?',
    'Arbitrar y moderar el funcionamiento regular de las instituciones, asumir la más alta representación del Estado y ejercer las funciones que le atribuyen la Constitución y las leyes. Sanciona y promulga las leyes, convoca y disuelve las Cortes y propone el candidato a presidente. No tiene un poder político autónomo de dirección.',
    ['derecho', 'corona'],
  ],
  [
    '¿Cuáles son las fuentes del ordenamiento jurídico español según el Código Civil?',
    'La ley, la costumbre y los principios generales del derecho. La costumbre solo rige en defecto de ley aplicable y no puede ser contraria a la moral o al orden público. La jurisprudencia complementa el ordenamiento, pero no es fuente en el mismo sentido que la ley.',
    ['derecho', 'fuentes'],
  ],
  [
    '¿Qué implica la jerarquía normativa?',
    'Que una norma inferior no puede contradecir a una superior. En España, la Constitución ocupa el vértice; por debajo, tratados, leyes, y después reglamentos. El principio de competencia puede desplazar al de jerarquía cuando dos normas del mismo rango regulan materias distintas, como ley estatal y ley autonómica.',
    ['derecho', 'jerarquia-normativa'],
  ],
  [
    '¿Qué diferencia hay entre ley y reglamento?',
    'La ley emana del poder legislativo, o excepcionalmente del ejecutivo como decreto-ley o decreto legislativo, y tiene rango superior. El reglamento lo dicta la administración en ejercicio de la potestad reglamentaria y está subordinado a la ley. Un reglamento ilegal puede ser anulado por la jurisdicción contencioso-administrativa.',
    ['derecho', 'ley', 'reglamento'],
  ],
  [
    '¿Qué significa la primacía del derecho de la Unión Europea?',
    'Que, en el ámbito de las competencias cedidas, una norma europea aplicable prevalece sobre una norma interna incompatible, incluso posterior. El Tribunal de Justicia la afirmó en Costa contra ENEL. No convierte a la Unión en un Estado, pero sí limita la aplicación de leyes nacionales contrarias.',
    ['derecho', 'union-europea', 'primacia'],
  ],
  [
    '¿Qué papel tiene el Tribunal Europeo de Derechos Humanos?',
    'Interpreta y aplica el Convenio Europeo de Derechos Humanos frente a los Estados parte. No es un tribunal de la Unión Europea. Sus sentencias obligan al Estado condenado; en España, el artículo 10.2 de la Constitución manda interpretar los derechos conforme a ese Convenio y a los tratados ratificados.',
    ['derecho', 'tedh', 'derechos-humanos'],
  ],
  [
    '¿Qué función cumple el Defensor del Pueblo?',
    'Es el alto comisionado de las Cortes Generales para defender los derechos del título I, supervisando la actividad de la administración. Puede investigar quejas, formular recomendaciones y, en ciertos casos, interponer recursos. No anula actos administrativos: su fuerza es de control y persuasión institucional.',
    ['derecho', 'defensor-del-pueblo'],
  ],
  [
    '¿Qué distingue los estados de alarma, excepción y sitio?',
    'La alarma responde a catástrofes, crisis sanitarias o paralización de servicios esenciales. La excepción, a una alteración grave del orden público. El sitio, a una insurrección o amenaza contra la soberanía. Los tres permiten modular derechos, con distinta intensidad, bajo control parlamentario.',
    ['derecho', 'estados-excepcionales'],
  ],
  [
    '¿Qué valor tiene el artículo 10.1 de la Constitución?',
    'Sitúa la dignidad de la persona, los derechos inviolables que le son inherentes, el libre desarrollo de la personalidad y el respeto a la ley y a los derechos de los demás como fundamento del orden político y de la paz social. No es un derecho autónomo más, sino el criterio que da sentido al catálogo de derechos. Orienta la interpretación de todo el título I.',
    ['derecho', 'dignidad', 'constitucion-1978'],
  ],
  [
    '¿Qué es la interpretación conforme a la Constitución?',
    'Entre varios sentidos posibles de una ley, el juez debe preferir el que sea compatible con la Constitución. Solo si ningún sentido razonable lo es procede plantear la cuestión de inconstitucionalidad. Preserva la ley y, a la vez, la supremacía constitucional.',
    ['derecho', 'interpretacion'],
  ],
];

const BUILT = [
  buildDeck(
    1,
    'Filosofía',
    'Metafísica, epistemología, ética y filosofía política, de Platón a Rawls. Nivel de introducción universitaria.',
    ['filosofia', 'humanidades', 'universidad'],
    'IMAGE',
    FILOSOFIA_COVER,
    FILOSOFIA,
  ),
  buildDeck(
    2,
    'Psicología cognitiva',
    'Memoria, atención, aprendizaje, sesgos y desarrollo. Conceptos de un primer curso universitario de psicología.',
    ['psicologia', 'cognicion', 'universidad'],
    'IMAGE',
    PSICOLOGIA_COVER,
    PSICOLOGIA,
  ),
  buildDeck(
    3,
    'Finanzas personales',
    'Interés, inflación, crédito, inversión, seguros y fiscalidad básica. Criterios de un curso universitario de economía doméstica.',
    ['finanzas', 'economia', 'universidad'],
    'COLOR',
    '#9A4A20',
    FINANZAS,
  ),
  buildDeck(
    4,
    'Fisiología y salud',
    'Homeostasis, sistemas orgánicos, inmunidad y metabolismo. Nivel de fisiología humana universitaria.',
    ['salud', 'fisiologia', 'universidad'],
    'IMAGE',
    SALUD_COVER,
    SALUD,
  ),
  buildDeck(
    5,
    'Historia contemporánea',
    'De la Revolución francesa a la globalización. Hechos, causas y consecuencias de un curso universitario.',
    ['historia', 'humanidades', 'universidad'],
    'IMAGE',
    HISTORIA_COVER,
    HISTORIA,
  ),
  buildDeck(
    6,
    'Microeconomía',
    'Oferta, demanda, elasticidad, estructuras de mercado y fallos de mercado. Introducción universitaria.',
    ['economia', 'microeconomia', 'universidad'],
    'COLOR',
    '#3E6B58',
    MICRO,
  ),
  buildDeck(
    7,
    'Biología celular',
    'Orgánulos, ciclo celular, expresión génica y bioenergética. Nivel de biología celular universitaria.',
    ['biologia', 'celula', 'universidad'],
    'COLOR',
    '#7DAB96',
    BIOLOGIA,
  ),
  buildDeck(
    8,
    'Derecho constitucional',
    'Constitución, derechos fundamentales y organización del Estado, con el marco de la Constitución de 1978.',
    ['derecho', 'constitucion', 'universidad'],
    'COLOR',
    '#1E1A16',
    DERECHO,
  ),
];

export const STARTER_DECKS: LibraryDeck[] = BUILT.map((item) => item.deck);
export const STARTER_CARDS: LibraryCard[] = BUILT.flatMap((item) => item.cards);
