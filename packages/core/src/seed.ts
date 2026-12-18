import type { AchievementDef, Challenge, Exercise, Experience, Modality, TemplatePreset, WorkoutTemplate } from '@vytrons/types';

function slug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

type ExSeed = [name: string, group: string, equipment: string, level: Experience, instructions: string, tips: string, premium?: 1];

const MUSCULACAO: ExSeed[] = [
  ['Supino reto com barra', 'Peito', 'Barra e banco reto', 'intermediario', 'Deite no banco, segure a barra na linha do peito e empurre até estender os braços, controlando a descida.', 'Mantenha as escápulas apoiadas no banco e os pés firmes no chão.'],
  ['Supino inclinado com halteres', 'Peito', 'Halteres e banco inclinado', 'intermediario', 'Com o banco a 30–45°, empurre os halteres para cima e para dentro até quase se tocarem.', 'Não deixe os halteres baterem; mantenha os punhos alinhados aos antebraços.'],
  ['Crucifixo com halteres', 'Peito', 'Halteres e banco reto', 'intermediario', 'Com os braços semiflexionados, abra os halteres em arco até a linha do peito e retorne.', 'Use carga moderada e foque em controlar a descida.'],
  ['Peitoral na máquina', 'Peito', 'Máquina peitoral', 'iniciante', 'Ajuste o assento para que os pegadores fiquem na linha do peito e empurre para frente.', 'Evite travar os cotovelos ao final da repetição.'],
  ['Crossover na polia', 'Peito', 'Polia alta e cordas', 'avancado', 'Com o tronco levemente inclinado, una as mãos à frente do corpo cruzando levemente e retorne.', 'Mantenha o abdômen contraído e não balance o tronco.', 1],
  ['Puxada frontal na polia', 'Costas', 'Polia alta e puxador', 'iniciante', 'Sentado, puxe a barra até a parte alta do peito, levando os cotovelos para baixo e para trás.', 'Não puxe atrás da nuca; mantenha o peito aberto.'],
  ['Remada curvada com barra', 'Costas', 'Barra', 'intermediario', 'Com o tronco inclinado e a coluna neutra, puxe a barra em direção ao abdômen e desça controlando.', 'Mantenha o core firme e o olhar à frente para proteger a lombar.'],
  ['Remada baixa na polia', 'Costas', 'Polia baixa e triângulo', 'iniciante', 'Sentado com os joelhos levemente flexionados, puxe o triângulo até o abdômen e retorne devagar.', 'Evite jogar o tronco para trás durante a puxada.'],
  ['Remada unilateral com halter', 'Costas', 'Halter e banco', 'intermediario', 'Apoie uma mão e um joelho no banco e puxe o halter em direção ao quadril.', 'Mantenha a lombar estável e o pescoço alinhado à coluna.'],
  ['Pullover na polia', 'Costas', 'Polia alta e barra', 'avancado', 'Em pé, com os braços estendidos, leve a barra até as coxas mantendo os cotovelos quase fixos.', 'Contraia o abdômen para não projetar a lombar.', 1],
  ['Desenvolvimento com halteres', 'Ombros', 'Halteres e banco', 'intermediario', 'Sentado, empurre os halteres acima da cabeça até os braços quase estenderem e desça controlando.', 'Não force a lombar para trás; mantenha o core ativo.'],
  ['Elevação lateral', 'Ombros', 'Halteres', 'iniciante', 'De pé, eleve os halteres lateralmente até a altura dos ombros e desça devagar.', 'Evite embalar o corpo; imagine despejar os halteres sem virar as mãos para cima.'],
  ['Elevação frontal', 'Ombros', 'Halteres ou corda', 'iniciante', 'Eleve os halteres à frente até a altura dos ombros, alternando ou simultaneamente.', 'Use carga leve e mantenha os cotovelos levemente flexionados.'],
  ['Face pull', 'Ombros', 'Polia e corda', 'intermediario', 'Com a corda na altura do rosto, puxe-a em direção ao queixo separando as pontas e levando os cotovelos para trás.', 'Trabalhe a escápula e evite inclinar o tronco para trás.', 1],
  ['Desenvolvimento militar com barra', 'Ombros', 'Barra e rack', 'avancado', 'Em pé, empurre a barra acima da cabeça até estender os braços e desça até a altura do queixo.', 'Aperte glúteos e abdômen para proteger a coluna.'],
  ['Rosca direta com barra', 'Bíceps', 'Barra reta ou W', 'iniciante', 'Em pé, flexione os cotovelos levando a barra até perto dos ombros e desça controlando.', 'Mantenha os cotovelos junto ao tronco, sem balançar o corpo.'],
  ['Rosca alternada com halteres', 'Bíceps', 'Halteres', 'iniciante', 'Alterne a flexão dos cotovelos girando as palmas para cima até a contração.', 'Evite levar os ombros à frente; foque no bíceps.'],
  ['Rosca martelo', 'Bíceps', 'Halteres', 'iniciante', 'Com as palmas voltadas uma para a outra, flexione os cotovelos mantendo os punhos neutros.', 'Desça em 2–3 segundos para aumentar o estímulo.'],
  ['Rosca Scott', 'Bíceps', 'Banco Scott e barra W', 'intermediario', 'Apoie os braços no banco Scott e flexione os cotovelos sem estender totalmente ao descer.', 'Não solte o peso de uma vez no fim da série.', 1],
  ['Tríceps na polia', 'Tríceps', 'Polia alta e corda ou barra', 'iniciante', 'Com os cotovelos junto ao tronco, estenda os braços para baixo até contrair o tríceps e retorne.', 'Mantenha os ombros baixos e os cotovelos parados.'],
  ['Tríceps testa', 'Tríceps', 'Barra W e banco', 'intermediario', 'Deitado, flexione apenas os cotovelos levando a barra à testa e estenda novamente.', 'Se sentir desconforto no cotovelo, reduza a amplitude.'],
  ['Tríceps francês', 'Tríceps', 'Halter e banco', 'intermediario', 'Sentado, com o braço acima da cabeça, flexione e estenda o cotovelo controlando o movimento.', 'Mantenha o cotovelo apontado para cima durante toda a série.'],
  ['Mergulho no banco', 'Tríceps', 'Banco ou cadeira', 'iniciante', 'Com as mãos na borda do banco e os pés à frente, flexione os cotovelos até 90° e empurre de volta.', 'Mantenha o quadril próximo ao banco e os ombros longe das orelhas.'],
  ['Rosca inversa', 'Antebraços', 'Barra W', 'intermediario', 'Com as palmas voltadas para baixo, flexione os cotovelos levando a barra até a altura do abdômen.', 'Use carga menor do que na rosca direta.'],
  ['Rosca de punho', 'Antebraços', 'Halteres e banco', 'iniciante', 'Apoie os antebraços nas coxas e flexione/extenda os punhos com os halteres.', 'Movimento curto e controlado, sem pressa.'],
  ['Abdominal na polia', 'Abdômen', 'Polia alta e corda', 'intermediario', 'Ajoelhado, puxe a corda em direção ao quadril flexionando o tronco e contraia o abdômen.', 'O movimento vem do abdômen, não dos braços.'],
  ['Elevação de pernas na barra', 'Abdômen', 'Barra fixa', 'avancado', 'Suspenso, eleve as pernas estendidas ou flexionadas até a linha do quadril e desça controlando.', 'Evite balançar o corpo; se necessário, use a versão flexionada.', 1],
  ['Abdominal na máquina', 'Abdômen', 'Máquina abdominal', 'iniciante', 'Ajuste a carga, flexione o tronco à frente do quadril e retorne sem soltar o peso.', 'Expire ao contrair e mantenha o movimento fluido.'],
  ['Agachamento livre', 'Quadríceps', 'Rack e barra', 'intermediario', 'Com a barra sobre os trapézios, sente o quadril para trás e para baixo até as coxas ficarem paralelas ao chão e suba.', 'Joelhos alinhados aos pés e coluna sempre neutra.'],
  ['Leg press 45°', 'Quadríceps', 'Leg press', 'iniciante', 'Empurre a plataforma com os pés na largura dos ombros até quase estender os joelhos e desça controlando.', 'Não deixe o quadril sair do apoio na descida.'],
  ['Cadeira extensora', 'Quadríceps', 'Cadeira extensora', 'iniciante', 'Estenda os joelhos até o topo do movimento e retorne devagar sem deixar a carga bater.', 'Ajuste o rolo na altura do tornozelo e mantenha o quadril apoiado.'],
  ['Agachamento búlgaro', 'Quadríceps', 'Halteres e banco', 'avancado', 'Com o pé de trás apoiado no banco, desça o joelho da frente em direção ao chão e suba.', 'Mantenha o tronco levemente inclinado e o pé da frente inteiro no chão.', 1],
  ['Afundo com halteres', 'Quadríceps', 'Halteres', 'intermediario', 'Dê um passo à frente, desça até os dois joelhos formarem 90° e retorne à posição inicial.', 'Alternar as pernas ajuda a manter o equilíbrio.'],
  ['Levantamento terra romeno', 'Posteriores', 'Barra', 'intermediario', 'Com os joelhos levemente flexionados, leve o quadril para trás descendo a barra pela frente das pernas e suba contraindo os glúteos.', 'Mantenha a barra próxima das pernas e a lombar neutra.'],
  ['Mesa flexora', 'Posteriores', 'Mesa flexora', 'iniciante', 'Deitado, flexione os joelhos levando os calcanhares aos glúteos e retorne controlando.', 'Não levante o quadril do apoio.'],
  ['Stiff com halteres', 'Posteriores', 'Halteres', 'intermediario', 'Com os halteres à frente das coxas, leve o quadril para trás descendo os pesos até sentir alongar os posteriores.', 'Amplitude confortável; pare antes de arredondar a lombar.'],
  ['Cadeira flexora', 'Posteriores', 'Cadeira flexora', 'iniciante', 'Sentado, flexione os joelhos levando os calcanhares para baixo e retorne sem soltar a carga.', 'Regule o encosto para que o joelho fique alinhado ao eixo da máquina.'],
  ['Elevação pélvica', 'Glúteos', 'Colchonete', 'iniciante', 'Deitado com os joelhos flexionados, eleve o quadril contraindo os glúteos e desça controlando.', 'Empurre o chão com os calcanhares e evite hiperextender a lombar.'],
  ['Hip thrust com barra', 'Glúteos', 'Barra e banco', 'intermediario', 'Apoie a parte superior das costas no banco, eleve o quadril com a barra sobre a bacia e desça.', 'Use proteção na barra e mantenha o queixo levemente recolhido.'],
  ['Abdução na máquina', 'Glúteos', 'Máquina abdutora', 'iniciante', 'Sentado, afaste os joelhos contra a resistência e retorne devagar.', 'Mantenha o tronco apoiado e evite impulso.'],
  ['Coice na polia', 'Glúteos', 'Polia baixa e tornozeleira', 'intermediario', 'Com a perna presa à polia, estenda o quadril para trás e retorne controlando.', 'Mantenha o tronco firme e não projete a lombar.', 1],
  ['Panturrilha em pé', 'Panturrilhas', 'Máquina ou step', 'iniciante', 'Sobe na ponta dos pés o máximo que conseguir e desça até alongar a panturrilha.', 'Faça uma pausa de 1 segundo no topo.'],
  ['Panturrilha sentado', 'Panturrilhas', 'Máquina sentada', 'iniciante', 'Sentado com a carga sobre os joelhos, suba na ponta dos pés e desça devagar.', 'Amplitude completa e sem quicar no final.'],
];

const CARDIO: ExSeed[] = [
  ['Corrida ao ar livre', 'Cardio', 'Ar livre', 'iniciante', 'Corra em ritmo confortável, mantendo passadas curtas e respiração regular.', 'Comece com 5 minutos de trote leve para aquecer.'],
  ['Caminhada ao ar livre', 'Cardio', 'Ar livre', 'iniciante', 'Caminhe em passo firme, com postura ereta e balanço natural dos braços.', 'Aumente o ritmo aos poucos se conseguir conversar sem cansar.'],
  ['Ciclismo', 'Cardio', 'Bicicleta', 'intermediario', 'Pedale mantendo cadência constante e aproveite as subidas para variar a intensidade.', 'Ajuste o selim na altura do quadril e use capacete.'],
  ['Corrida na esteira', 'Cardio', 'Esteira', 'iniciante', 'Corra com inclinação de 1% e velocidade que permita manter uma conversa curta.', 'Não se segure nas barras laterais durante a corrida.'],
  ['Caminhada na esteira', 'Cardio', 'Esteira', 'iniciante', 'Caminhe em velocidade moderada, alternando com inclinação leve para intensificar.', 'Mantenha os braços livres e o olhar à frente.'],
  ['Bicicleta ergométrica', 'Cardio', 'Bicicleta ergométrica', 'iniciante', 'Pedale em ritmo constante, ajustando a carga para manter a respiração controlada.', 'Regule o banco para que o joelho fique levemente flexionado no ponto mais baixo.'],
  ['Elíptico', 'Cardio', 'Elíptico', 'intermediario', 'Mexa braços e pernas de forma coordenada, mantendo o tronco ereto.', 'Evite apoiar o peso todo nos braços.'],
  ['Pular corda', 'Cardio', 'Corda', 'intermediario', 'Pule com os pés juntos, saltos baixos e pulso controlando a corda.', 'Aterrisse na ponta dos pés e mantenha os joelhos levemente flexionados.'],
  ['HIIT na esteira', 'Cardio', 'Esteira', 'avancado', 'Alterne períodos curtos de corrida forte com períodos de recuperação leve.', 'Aqueça por 5 minutos e respeite os limites do seu condicionamento.', 1],
];

const CASA: ExSeed[] = [
  ['Flexão de braços', 'Peito', 'Peso do corpo', 'iniciante', 'Com as mãos na largura dos ombros, desça o peito até perto do chão mantendo o corpo alinhado e empurre de volta.', 'Se for difícil, apoie os joelhos ou as mãos em uma superfície elevada.'],
  ['Flexão inclinada', 'Peito', 'Banco ou parede', 'iniciante', 'Apoie as mãos em uma superfície firme e execute a flexão mantendo corpo alinhado.', 'Quanto mais alta a superfície, mais fácil o exercício.'],
  ['Agachamento em casa', 'Pernas', 'Peso do corpo', 'iniciante', 'De pé, sente o quadril para trás e para baixo até a altura confortável e suba empurrando o chão.', 'Joelhos alinhados aos pés e peso distribuído no meio dos pés.'],
  ['Afundo alternado', 'Pernas', 'Peso do corpo', 'iniciante', 'Dê um passo à frente, desça o joelho de trás em direção ao chão e retorne, alternando as pernas.', 'Mantenha o tronco ereto e o equilíbrio em um ponto fixo.'],
  ['Agachamento com salto', 'Pernas', 'Peso do corpo', 'avancado', 'Agache levemente e salte para cima, aterrissando suave com joelhos flexionados.', 'Aterrisse silenciosamente; evite saltar em superfícies duras descalço.', 1],
  ['Abdominal supra', 'Abdômen', 'Colchonete', 'iniciante', 'Deitado com joelhos flexionados, eleve a parte superior do tronco contraindo o abdômen e desça devagar.', 'Não puxe a cabeça com as mãos.'],
  ['Abdominal remador', 'Abdômen', 'Colchonete', 'intermediario', 'Sentado, leve o tronco para trás e ao mesmo tempo flexione os joelhos trazendo os joelhos ao peito.', 'Mantenha o movimento controlado e o abdômen contraído.'],
  ['Prancha', 'Abdômen', 'Colchonete', 'iniciante', 'Apoie antebraços e pontas dos pés, mantendo o corpo em linha reta e o abdômen firme.', 'Não deixe o quadril subir nem a lombar cair.'],
  ['Prancha lateral', 'Abdômen', 'Colchonete', 'intermediario', 'De lado, apoie um antebraço e os pés, elevando o quadril e mantendo o corpo alinhado.', 'Se necessário, flexione os joelhos para facilitar.'],
  ['Polichinelos', 'Corpo inteiro', 'Peso do corpo', 'iniciante', 'Salte abrindo as pernas e os braços e retorne fechando, em ritmo constante.', 'Aterrisse suave com os joelhos levemente flexionados.'],
  ['Burpee', 'Corpo inteiro', 'Peso do corpo', 'avancado', 'Agache, apoie as mãos, estenda as pernas em prancha, retorne, agache e salte para cima.', 'Reduza o ritmo ou retire o salto se a respiração descontrolar.', 1],
  ['Ponte de glúteo', 'Glúteos', 'Colchonete', 'iniciante', 'Deitado com os joelhos flexionados, eleve o quadril contraindo os glúteos e desça devagar.', 'Evite arquear a lombar; o movimento é curto e firme.'],
  ['Mountain climber', 'Corpo inteiro', 'Peso do corpo', 'intermediario', 'Na posição de prancha, alterne os joelhos em direção ao peito em ritmo controlado.', 'Mantenha o quadril estável e os ombros sobre as mãos.'],
  ['Mobilidade de quadril', 'Mobilidade', 'Colchonete', 'iniciante', 'Faça círculos suaves com o quadril, alongue flexores e rotadores por 30 a 45 segundos cada.', 'Mantenha a respiração calma e nunca force além de um leve desconforto.'],
  ['Alongamento de posterior', 'Mobilidade', 'Colchonete', 'iniciante', 'Sentado com uma perna estendida, incline o tronco em direção ao pé mantendo as costas neutras.', 'Segure de 20 a 30 segundos sem balançar.'],
];

function buildExercises(): Exercise[] {
  const out: Exercise[] = [];
  const add = (modality: Modality, list: ExSeed[]) => {
    for (const [name, group, equipment, level, instructions, tips, premium] of list) {
      out.push({ id: `ex-${slug(name)}`, name, modality, group, equipment, level, instructions, tips, ...(premium ? { premium: true } : {}) });
    }
  };
  add('musculacao', MUSCULACAO);
  add('cardio', CARDIO);
  add('casa', CASA);
  return out;
}

export const EXERCISES: Exercise[] = buildExercises();

const e = (name: string, sets: number, reps: string, restSec: number): TemplatePreset => [name, sets, reps, restSec];

function T(name: string, modality: Modality, level: Experience, durationMin: number, description: string, premium: boolean, exercises: TemplatePreset[]): WorkoutTemplate {
  return { id: `tpl-${slug(name)}`, name, modality, level, durationMin, description, exercises, premium };
}

export const TEMPLATES: WorkoutTemplate[] = [
  T('Full Body Iniciante A', 'musculacao', 'iniciante', 45, 'Adaptação geral com movimentos básicos para começar com segurança.', false, [
    e('Agachamento livre', 3, '10', 90), e('Supino reto com barra', 3, '10', 90), e('Puxada frontal na polia', 3, '10', 90), e('Prancha', 3, '30–45s', 60),
  ]),
  T('Full Body Iniciante B', 'musculacao', 'iniciante', 45, 'Segunda rotina de base para alternar com o Full Body A.', false, [
    e('Leg press 45°', 3, '12', 90), e('Remada baixa na polia', 3, '10', 90), e('Desenvolvimento com halteres', 3, '10', 90), e('Abdominal supra', 3, '15', 60),
  ]),
  T('Peito e Tríceps', 'musculacao', 'intermediario', 50, 'Empurrar: peitoral completo seguido de tríceps.', false, [
    e('Supino reto com barra', 4, '8–10', 120), e('Supino inclinado com halteres', 3, '10', 90), e('Crucifixo com halteres', 3, '12', 60), e('Tríceps na polia', 3, '12', 60), e('Tríceps testa', 3, '10', 60),
  ]),
  T('Costas e Bíceps', 'musculacao', 'intermediario', 50, 'Puxar: dorsais, meio das costas e bíceps.', false, [
    e('Puxada frontal na polia', 4, '8–10', 120), e('Remada curvada com barra', 3, '10', 90), e('Remada baixa na polia', 3, '12', 60), e('Rosca direta com barra', 3, '10', 60), e('Rosca alternada com halteres', 3, '12', 60),
  ]),
  T('Pernas Completo', 'musculacao', 'intermediario', 50, 'Treino completo de membros inferiores.', false, [
    e('Agachamento livre', 4, '8', 120), e('Leg press 45°', 3, '12', 90), e('Cadeira extensora', 3, '12', 60), e('Mesa flexora', 3, '12', 60), e('Panturrilha em pé', 4, '15', 45),
  ]),
  T('Ombros e Abdômen', 'musculacao', 'intermediario', 40, 'Ombros em três direções com core ao final.', false, [
    e('Desenvolvimento com halteres', 4, '10', 90), e('Elevação lateral', 3, '12', 60), e('Elevação frontal', 3, '12', 60), e('Abdominal na máquina', 3, '15', 45), e('Prancha lateral', 3, '30s', 45),
  ]),
  T('Superiores', 'musculacao', 'intermediario', 55, 'Peito, costas, ombros e braços em uma única sessão.', false, [
    e('Supino reto com barra', 4, '8', 90), e('Puxada frontal na polia', 4, '10', 90), e('Remada unilateral com halter', 3, '10', 60), e('Desenvolvimento com halteres', 3, '10', 60), e('Rosca direta com barra', 3, '12', 60), e('Tríceps na polia', 3, '12', 60),
  ]),
  T('Inferiores', 'musculacao', 'intermediario', 55, 'Força e volume para pernas e glúteos.', false, [
    e('Agachamento livre', 4, '8', 120), e('Levantamento terra romeno', 4, '10', 90), e('Leg press 45°', 3, '12', 90), e('Cadeira flexora', 3, '12', 60), e('Elevação pélvica', 3, '15', 60), e('Panturrilha sentado', 4, '15', 45),
  ]),
  T('Push — Empurrar', 'musculacao', 'intermediario', 50, 'Peito, ombros e tríceps com empurrões multiarticulares.', false, [
    e('Supino reto com barra', 4, '8', 120), e('Supino inclinado com halteres', 3, '10', 90), e('Desenvolvimento com halteres', 3, '10', 90), e('Elevação lateral', 3, '12', 60), e('Tríceps na polia', 3, '12', 60),
  ]),
  T('Pull — Puxar', 'musculacao', 'intermediario', 50, 'Costas e bíceps com puxadas e remadas.', false, [
    e('Puxada frontal na polia', 4, '8', 120), e('Remada curvada com barra', 3, '10', 90), e('Remada baixa na polia', 3, '12', 60), e('Rosca direta com barra', 3, '10', 60), e('Rosca martelo', 3, '12', 60),
  ]),
  T('Glúteos e Posteriores', 'musculacao', 'intermediario', 45, 'Ênfase em glúteos e cadeia posterior.', false, [
    e('Hip thrust com barra', 4, '10', 90), e('Levantamento terra romeno', 4, '10', 90), e('Cadeira flexora', 3, '12', 60), e('Abdução na máquina', 3, '15', 45), e('Elevação pélvica', 3, '15', 45),
  ]),
  T('Braços', 'musculacao', 'iniciante', 40, 'Bíceps, tríceps e antebraços.', false, [
    e('Rosca direta com barra', 3, '10', 60), e('Rosca martelo', 3, '12', 60), e('Rosca inversa', 3, '12', 45), e('Tríceps na polia', 3, '12', 60), e('Tríceps francês', 3, '10', 60),
  ]),
  T('Peito e Costas', 'musculacao', 'intermediario', 50, 'Antagonistas em um treino equilibrado.', false, [
    e('Supino reto com barra', 4, '8', 90), e('Puxada frontal na polia', 4, '8', 90), e('Crucifixo com halteres', 3, '12', 60), e('Remada baixa na polia', 3, '10', 60), e('Remada unilateral com halter', 3, '10', 60),
  ]),
  T('Pernas e Glúteos', 'musculacao', 'intermediario', 50, 'Quadríceps, glúteos e panturrilhas.', false, [
    e('Agachamento livre', 4, '8', 120), e('Leg press 45°', 3, '12', 90), e('Hip thrust com barra', 4, '10', 90), e('Cadeira extensora', 3, '12', 60), e('Panturrilha em pé', 4, '15', 45),
  ]),
  T('Força Total', 'musculacao', 'intermediario', 55, 'Os cinco grandes padrões de movimento com foco em carga.', false, [
    e('Agachamento livre', 4, '6–8', 150), e('Supino reto com barra', 4, '6–8', 150), e('Levantamento terra romeno', 4, '8', 120), e('Puxada frontal na polia', 3, '8', 90), e('Desenvolvimento com halteres', 3, '8', 90),
  ]),
  T('Hipertrofia Peito', 'musculacao', 'intermediario', 50, 'Volume alto para peitoral com variações de ângulo.', false, [
    e('Supino reto com barra', 4, '10', 90), e('Supino inclinado com halteres', 4, '10', 90), e('Crucifixo com halteres', 3, '12', 60), e('Peitoral na máquina', 3, '12', 60),
  ]),
  T('Hipertrofia Costas', 'musculacao', 'intermediario', 50, 'Volume alto para todos os feixes das costas.', false, [
    e('Puxada frontal na polia', 4, '10', 90), e('Remada curvada com barra', 4, '10', 90), e('Remada baixa na polia', 3, '12', 60), e('Remada unilateral com halter', 3, '12', 60),
  ]),
  T('Hipertrofia Pernas', 'musculacao', 'intermediario', 55, 'Sessão de pernas com foco em quadríceps e posterior.', false, [
    e('Agachamento livre', 4, '10', 90), e('Leg press 45°', 4, '12', 90), e('Cadeira extensora', 3, '12', 60), e('Mesa flexora', 3, '12', 60), e('Panturrilha sentado', 4, '15', 45),
  ]),
  T('Corrida Iniciante 20 min', 'cardio', 'iniciante', 20, 'Primeira corrida guiada, do aquecimento ao trote.', false, [
    e('Corrida ao ar livre', 1, '20 min (trote leve)', 0),
  ]),
  T('Caminhada Ativa 30 min', 'cardio', 'iniciante', 30, 'Caminhada em passo firme para condicionamento e queima.', false, [
    e('Caminhada ao ar livre', 1, '30 min', 0),
  ]),
  T('Ciclismo 40 min', 'cardio', 'intermediario', 40, 'Pedal de resistência com cadência constante.', false, [
    e('Ciclismo', 1, '40 min', 0),
  ]),
  T('Esteira Intervalada', 'cardio', 'intermediario', 25, 'Alternância entre estímulos fortes e leves na esteira.', false, [
    e('Corrida na esteira', 8, '1 min forte / 1 min leve', 30),
  ]),
  T('Cardio Leve 15 min', 'cardio', 'iniciante', 15, 'Sessão curta para dias de pouca disponibilidade.', false, [
    e('Bicicleta ergométrica', 1, '15 min', 0),
  ]),
  T('Pular Corda 10 min', 'cardio', 'intermediario', 10, 'Cardio rápido em blocos de 2 minutos.', false, [
    e('Pular corda', 5, '2 min', 45),
  ]),
  T('Treino em Casa A', 'casa', 'iniciante', 30, 'Corpo inteiro usando apenas o peso do corpo.', false, [
    e('Flexão de braços', 3, '10', 60), e('Agachamento em casa', 3, '15', 60), e('Prancha', 3, '30s', 45), e('Polichinelos', 3, '30', 45),
  ]),
  T('Treino em Casa B', 'casa', 'iniciante', 30, 'Variação do treino A com foco em glúteos e core.', false, [
    e('Flexão inclinada', 3, '12', 60), e('Afundo alternado', 3, '10', 60), e('Abdominal supra', 3, '15', 45), e('Ponte de glúteo', 3, '15', 45),
  ]),
  T('Core em Casa', 'casa', 'iniciante', 20, 'Estabilidade e força de tronco sem equipamentos.', false, [
    e('Prancha', 3, '40s', 45), e('Prancha lateral', 3, '25s', 45), e('Abdominal supra', 3, '15', 45), e('Abdominal remador', 3, '12', 45),
  ]),
  T('Mobilidade 10 min', 'casa', 'iniciante', 10, 'Rotina curta de mobilidade e alongamento.', false, [
    e('Mobilidade de quadril', 3, '45s', 20), e('Alongamento de posterior', 3, '30s', 20),
  ]),
  T('Corpo Inteiro Sem Equipamento', 'casa', 'iniciante', 35, 'Full body em casa com movimentos simples.', false, [
    e('Polichinelos', 3, '30', 45), e('Flexão de braços', 3, '10', 60), e('Agachamento em casa', 3, '15', 60), e('Afundo alternado', 3, '10', 60), e('Prancha', 3, '30s', 45),
  ]),
  T('Glúteos em Casa', 'casa', 'iniciante', 25, 'Sessão rápida para glúteos e pernas.', false, [
    e('Ponte de glúteo', 4, '15', 45), e('Agachamento em casa', 3, '15', 60), e('Afundo alternado', 3, '10', 60), e('Prancha lateral', 3, '25s', 45),
  ]),
  T('Hipertrofia Avançada Push/Pull', 'musculacao', 'avancado', 65, 'Alto volume para atletas experientes em academia.', true, [
    e('Crossover na polia', 4, '12', 60), e('Supino inclinado com halteres', 4, '10', 90), e('Desenvolvimento militar com barra', 4, '8', 120), e('Pullover na polia', 4, '12', 60), e('Rosca Scott', 3, '10', 60), e('Tríceps testa', 3, '10', 60),
  ]),
  T('Força Máxima 5x5', 'musculacao', 'avancado', 60, 'Protocolo de força com cargas altas e descanso longo.', true, [
    e('Agachamento livre', 5, '5', 180), e('Supino reto com barra', 5, '5', 180), e('Levantamento terra romeno', 5, '5', 180), e('Desenvolvimento militar com barra', 5, '5', 150),
  ]),
  T('Protocolo HIIT 20 min', 'cardio', 'avancado', 20, 'Alta intensidade com intervalos curtos e recuperação ativa.', true, [
    e('HIIT na esteira', 8, '30s forte / 90s leve', 0), e('Pular corda', 4, '45s', 30),
  ]),
  T('Corrida Intervalada Avançada', 'cardio', 'avancado', 35, 'Tiros de 1 minuto para melhorar VO₂ e resistência.', true, [
    e('Corrida ao ar livre', 10, '1 min forte / 1 min trote', 0),
  ]),
  T('Pernas Avançado', 'musculacao', 'avancado', 60, 'Volume avançado para membros inferiores.', true, [
    e('Agachamento búlgaro', 4, '10', 90), e('Agachamento livre', 4, '8', 120), e('Leg press 45°', 4, '12', 90), e('Cadeira extensora', 3, '15', 60), e('Mesa flexora', 3, '12', 60), e('Panturrilha sentado', 4, '15', 45),
  ]),
  T('Core Avançado', 'casa', 'avancado', 30, 'Circuito intenso de core e condicionamento.', true, [
    e('Burpee', 4, '10', 45), e('Mountain climber', 4, '40s', 45), e('Prancha', 3, '60s', 45), e('Abdominal remador', 3, '15', 45), e('Prancha lateral', 3, '30s', 45),
  ]),
  T('Treino Funcional em Casa', 'casa', 'intermediario', 40, 'Circuito funcional sem equipamentos.', true, [
    e('Burpee', 3, '10', 60), e('Agachamento com salto', 3, '10', 60), e('Flexão de braços', 3, '12', 60), e('Mountain climber', 3, '40s', 45), e('Polichinelos', 3, '40', 45),
  ]),
  T('Resistência Cardio 60 min', 'cardio', 'intermediario', 60, 'Sessão longa de resistência aeróbica.', true, [
    e('Ciclismo', 1, '60 min ritmo constante', 0),
  ]),
  T('Full Body 4x por Semana', 'musculacao', 'intermediario', 55, 'Equilíbrio entre força e condicionamento para rotinas frequentes.', true, [
    e('Agachamento livre', 4, '8', 90), e('Supino reto com barra', 4, '8', 90), e('Puxada frontal na polia', 4, '10', 90), e('Desenvolvimento com halteres', 3, '10', 60), e('Afundo com halteres', 3, '10', 60), e('Prancha', 3, '45s', 45),
  ]),
  T('Ombro e Trapézio', 'musculacao', 'avancado', 45, 'Volume extra para deltoides e parte superior das costas.', true, [
    e('Desenvolvimento militar com barra', 4, '8', 120), e('Elevação lateral', 4, '12', 60), e('Elevação frontal', 3, '12', 60), e('Face pull', 4, '15', 60), e('Puxada frontal na polia', 3, '12', 60),
  ]),
];

export const CHALLENGES: Challenge[] = [
  { id: 'ch-7-consistencia', title: '7 Dias de Consistência', description: 'Fique ativo em 5 dos próximos 7 dias.', days: 7, metric: 'consistencia', target: 5, premium: false },
  { id: 'ch-7-cardio', title: '7 Dias de Cardio', description: 'Registre 3 sessões de cardio em 7 dias.', days: 7, metric: 'cardio', target: 3, premium: false },
  { id: 'ch-15-frequencia', title: '15 Dias de Frequência', description: 'Conclua 8 treinos em 15 dias.', days: 15, metric: 'treinos', target: 8, premium: false },
  { id: 'ch-15-cardio', title: '15 Dias de Cardio', description: 'Registre 6 sessões de cardio em 15 dias.', days: 15, metric: 'cardio', target: 6, premium: false },
  { id: 'ch-30-consistencia', title: '30 Dias de Consistência', description: 'Fique ativo em 20 dias ao longo de 30 dias.', days: 30, metric: 'consistencia', target: 20, premium: false },
  { id: 'ch-30-frequencia', title: '30 Dias de Frequência', description: 'Conclua 16 treinos em 30 dias.', days: 30, metric: 'treinos', target: 16, premium: false },
  { id: 'ch-p-7-hiit', title: 'Premium: 7 Dias HIIT', description: 'Registre 5 sessões de cardio em 7 dias.', days: 7, metric: 'cardio', target: 5, premium: true },
  { id: 'ch-p-15-forca', title: 'Premium: 15 Dias Força', description: 'Conclua 10 treinos de musculação em 15 dias.', days: 15, metric: 'treinos', target: 10, premium: true },
  { id: 'ch-p-30-disciplina', title: 'Premium: 30 Dias Disciplina Total', description: 'Fique ativo em 24 dias ao longo de 30 dias.', days: 30, metric: 'consistencia', target: 24, premium: true },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-workout', name: 'Primeiro treino', description: 'Conclua sua primeira sessão de treino.', icon: 'Dumbbell' },
  { id: 'first-cardio', name: 'Primeiro cardio', description: 'Registre uma atividade de cardio.', icon: 'HeartPulse' },
  { id: 'first-week', name: 'Primeira semana concluída', description: 'Cumpra todos os dias de treino programados em uma semana.', icon: 'CalendarCheck' },
  { id: 'weekly-goal', name: 'Meta semanal alcançada', description: 'Bata sua meta de treinos da semana.', icon: 'Target' },
  { id: 'ten-workouts', name: 'Dez treinos realizados', description: 'Conclua 10 sessões de treino.', icon: 'Flame' },
  { id: 'first-challenge', name: 'Primeiro desafio concluído', description: 'Conclua um desafio do VYTRON.', icon: 'Trophy' },
  { id: 'hydration', name: 'Hidratação em dia', description: 'Bata sua meta diária de água.', icon: 'Droplets' },
  { id: 'thirty-days', name: 'Trinta dias de consistência', description: 'Alcance uma sequência de 30 dias ativos.', icon: 'ShieldCheck' },
  { id: 'hundred-workouts', name: 'Cem treinos', description: 'Conclua 100 sessões de treino.', icon: 'Medal' },
];

export const EXERCISE_BY_NAME = new Map(EXERCISES.map((ex) => [ex.name, ex]));
