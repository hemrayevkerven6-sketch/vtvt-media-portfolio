import type { Lang } from '../lib/site';

export interface VolunteeringMedia {
  src: string;
  type: 'photo' | 'certificate';
  alt: Record<Lang, string>;
  caption: Record<Lang, string>;
}

export interface VolunteeringExperience {
  id: string;
  title: Record<Lang, string>;
  category: Record<Lang, string>;
  location: Record<Lang, string>;
  date: Record<Lang, string>;
  organization: Record<Lang, string>;
  description: Record<Lang, string>;
  role: Record<Lang, string>;
  skills: Record<Lang, string[]>;
  cover: string;
  coverAlt: Record<Lang, string>;
  media: VolunteeringMedia[];
}

const IMG = '/images/volunteering';

/**
 * Volunteering & community experiences.
 *
 * To add another experience:
 * 1. Put its optimized images in `public/images/volunteering/<id>/` (including a `cover.webp`).
 * 2. Add a new object below with localized title/description/role/skills and its own `media` array.
 * Each experience keeps its own media list, so gallery navigation never mixes images between cards.
 */
export const VOLUNTEERING_EXPERIENCES: VolunteeringExperience[] = [
  {
    id: 'valea-muntelui',
    title: {
      en: 'University Promotion & Educational Volunteering',
      ro: 'Promovare universitară și voluntariat educațional',
    },
    category: { en: 'University volunteering', ro: 'Voluntariat universitar' },
    location: { en: 'Valea Muntelui, Romania', ro: 'Valea Muntelui, România' },
    date: { en: '2026', ro: '2026' },
    organization: {
      en: 'Petroleum-Gas University of Ploiești (UPG)',
      ro: 'Universitatea Petrol-Gaze din Ploiești (UPG)',
    },
    description: {
      en: 'Participated in an educational outreach activity at a local school in the Valea Muntelui region, representing the Petroleum-Gas University of Ploiești.',
      ro: 'Am participat la o activitate de promovare educațională la o școală locală din regiunea Valea Muntelui, reprezentând Universitatea Petrol-Gaze din Ploiești.',
    },
    role: {
      en: 'Introduced the university to students, presented my field of study — Automation and Applied Informatics Engineering — and explained what we learn, the practical applications of our studies, and potential career opportunities. I also interacted with students, answered their questions, and shared my experience as an international university student in Romania.',
      ro: 'Am prezentat universitatea elevilor, am prezentat domeniul meu de studiu — Automatică și Informatică Aplicată — și am explicat ce învățăm, aplicațiile practice ale studiilor și posibilele oportunități de carieră. De asemenea, am interacționat cu elevii, am răspuns la întrebările lor și mi-am împărtășit experiența de student internațional în România.',
    },
    skills: {
      en: ['University representation', 'Public speaking', 'Communication', 'Education'],
      ro: ['Reprezentare universitară', 'Vorbire în public', 'Comunicare', 'Educație'],
    },
    cover: `${IMG}/valea-muntelui/cover.webp`,
    coverAlt: {
      en: 'Students and teachers gathered around a robotics and engineering demonstration table at a school in Valea Muntelui',
      ro: 'Elevi și profesori adunați în jurul unei mese de demonstrație de robotică și inginerie la o școală din Valea Muntelui',
    },
    media: [
      {
        src: `${IMG}/valea-muntelui/classroom.webp`,
        type: 'photo',
        alt: {
          en: 'Robotics and engineering demonstration table with UPG banners at a school in Valea Muntelui',
          ro: 'Masă de demonstrație de robotică și inginerie cu bannere UPG la o școală din Valea Muntelui',
        },
        caption: {
          en: 'Robotics and engineering demonstration at the local school in Valea Muntelui.',
          ro: 'Demonstrație de robotică și inginerie la școala locală din Valea Muntelui.',
        },
      },
    ],
  },
  {
    id: 'open-day-upg',
    title: { en: 'Open Day – UPG', ro: 'Ziua Porților Deschise – UPG' },
    category: { en: 'University volunteering', ro: 'Voluntariat universitar' },
    location: { en: 'Ploiești, Romania', ro: 'Ploiești, România' },
    date: { en: 'TODO: date to confirm', ro: 'TODO: data de confirmat' },
    organization: {
      en: 'Petroleum-Gas University of Ploiești (UPG)',
      ro: 'Universitatea Petrol-Gaze din Ploiești (UPG)',
    },
    description: {
      en: 'Open Day at the Petroleum-Gas University of Ploiești, introducing visitors and families to the university and its engineering fields.',
      ro: 'Ziua Porților Deschise la Universitatea Petrol-Gaze din Ploiești, în care am prezentat vizitatorilor și familiilor universitatea și domeniile sale de inginerie.',
    },
    role: {
      en: 'Presented the Automation, Electrical Engineering and Robotics fields to visitors and families, demonstrated engineering technologies, answered questions and encouraged young people to explore engineering.',
      ro: 'Am prezentat domeniile Automatică, Inginerie Electrică și Robotică vizitatorilor și familiilor, am demonstrat tehnologii de inginerie, am răspuns la întrebări și i-am încurajat pe tineri să exploreze ingineria.',
    },
    skills: {
      en: ['University representation', 'Technical demonstration', 'Public speaking', 'Communication'],
      ro: ['Reprezentare universitară', 'Demonstrație tehnică', 'Vorbire în public', 'Comunicare'],
    },
    cover: `${IMG}/open-day-upg/cover.webp`,
    coverAlt: {
      en: 'Group of UPG students and teachers behind a table with robotics, solar and electrical engineering projects at Open Day',
      ro: 'Grup de studenți și profesori UPG în spatele unei mese cu proiecte de robotică, energie solară și inginerie electrică la Ziua Porților Deschise',
    },
    media: [
      {
        src: `${IMG}/open-day-upg/group.webp`,
        type: 'photo',
        alt: {
          en: 'UPG students and teachers presenting robotics, solar and electrical engineering projects at Open Day',
          ro: 'Studenți și profesori UPG care prezintă proiecte de robotică, energie solară și inginerie electrică la Ziua Porților Deschise',
        },
        caption: {
          en: 'Open Day – UPG: robotics, solar and electrical engineering projects on display.',
          ro: 'Ziua Porților Deschise – UPG: proiecte de robotică, energie solară și inginerie electrică prezentate vizitatorilor.',
        },
      },
    ],
  },
  {
    id: 'solar-energy-demo',
    title: {
      en: 'Solar Energy & Engineering Demonstration',
      ro: 'Demonstrație de energie solară și inginerie',
    },
    category: { en: 'Technical volunteering', ro: 'Voluntariat tehnic' },
    location: { en: 'Ploiești, Romania', ro: 'Ploiești, România' },
    date: { en: 'TODO: date to confirm', ro: 'TODO: data de confirmat' },
    organization: {
      en: 'Petroleum-Gas University of Ploiești (UPG)',
      ro: 'Universitatea Petrol-Gaze din Ploiești (UPG)',
    },
    description: {
      en: 'Presented solar energy technology to high school students, explaining how photovoltaic panels convert sunlight into electrical energy and introducing them to practical applications of renewable energy.',
      ro: 'Am prezentat tehnologia energiei solare elevilor de liceu, explicând cum transformă panourile fotovoltaice lumina soarelui în energie electrică și introducându-i în aplicațiile practice ale energiei regenerabile.',
    },
    role: {
      en: 'Presenter — solar energy technical demonstration.',
      ro: 'Prezentator — demonstrație tehnică de energie solară.',
    },
    skills: {
      en: ['Renewable Energy', 'Technical Presentation', 'Public Speaking', 'Communication'],
      ro: ['Energie regenerabilă', 'Prezentare tehnică', 'Vorbire în public', 'Comunicare'],
    },
    cover: `${IMG}/solar-energy-demo/cover.webp`,
    coverAlt: {
      en: 'Kerven standing beside a photovoltaic panel demonstration with meters and a light bulb',
      ro: 'Kerven lângă o demonstrație cu panou fotovoltaic, aparate de măsură și un bec',
    },
    media: [
      {
        src: `${IMG}/solar-energy-demo/solar-panel.webp`,
        type: 'photo',
        alt: {
          en: 'Photovoltaic panel demonstration with meters, a light bulb and electrical connections',
          ro: 'Demonstrație cu panou fotovoltaic, aparate de măsură, un bec și conexiuni electrice',
        },
        caption: {
          en: 'Photovoltaic panel demonstration with meters, a light bulb and electrical connections.',
          ro: 'Demonstrație cu panou fotovoltaic, aparate de măsură, un bec și conexiuni electrice.',
        },
      },
    ],
  },
  {
    id: 'robotics-summer-fest-2025',
    title: { en: 'Robotics Summer Fest 2025', ro: 'Robotics Summer Fest 2025' },
    category: { en: 'Technical volunteering', ro: 'Voluntariat tehnic' },
    location: { en: 'Ploiești, Romania', ro: 'Ploiești, România' },
    date: { en: '2025', ro: '2025' },
    organization: {
      en: 'Petroleum-Gas University of Ploiești (UPG)',
      ro: 'Universitatea Petrol-Gaze din Ploiești (UPG)',
    },
    description: {
      en: 'Represented Petroleum-Gas University of Ploiești at a robotics and technology festival, presenting the university’s engineering fields.',
      ro: 'Am reprezentat Universitatea Petrol-Gaze din Ploiești la un festival de robotică și tehnologie, prezentând domeniile de inginerie ale universității.',
    },
    role: {
      en: 'Demonstrated robotics projects and electrical engineering technologies, explained their practical applications, and engaged with visitors interested in engineering and innovation.',
      ro: 'Am demonstrat proiecte de robotică și tehnologii de inginerie electrică, am explicat aplicațiile lor practice și am interacționat cu vizitatorii interesați de inginerie și inovație.',
    },
    skills: {
      en: ['Robotics', 'Electrical Engineering', 'Technical Demonstration', 'Public Speaking', 'University Representation'],
      ro: ['Robotică', 'Inginerie electrică', 'Demonstrație tehnică', 'Vorbire în public', 'Reprezentare universitară'],
    },
    cover: `${IMG}/robotics-summer-fest-2025/cover.webp`,
    coverAlt: {
      en: 'UPG team standing in front of white tents outside the university building at Robotics Summer Fest',
      ro: 'Echipa UPG în fața corturilor albe din exteriorul clădirii universității, la Robotics Summer Fest',
    },
    media: [
      {
        src: `${IMG}/robotics-summer-fest-2025/outdoor.webp`,
        type: 'photo',
        alt: {
          en: 'UPG team standing in front of white tents outside the university building at Robotics Summer Fest',
          ro: 'Echipa UPG în fața corturilor albe din exteriorul clădirii universității, la Robotics Summer Fest',
        },
        caption: {
          en: 'Outdoor stand at Robotics Summer Fest 2025.',
          ro: 'Standul exterior de la Robotics Summer Fest 2025.',
        },
      },
      {
        src: `${IMG}/robotics-summer-fest-2025/group.webp`,
        type: 'photo',
        alt: {
          en: 'Large group of UPG volunteers and teachers at Robotics Summer Fest in front of university banners',
          ro: 'Grup mare de voluntari și profesori UPG la Robotics Summer Fest, în fața bannerelor universității',
        },
        caption: {
          en: 'UPG team at Robotics Summer Fest 2025.',
          ro: 'Echipa UPG la Robotics Summer Fest 2025.',
        },
      },
      {
        src: `${IMG}/robotics-summer-fest-2025/team.webp`,
        type: 'photo',
        alt: {
          en: 'UPG students and a teacher posing in front of university banners at Robotics Summer Fest',
          ro: 'Studenți și un profesor UPG pozând în fața bannerelor universității la Robotics Summer Fest',
        },
        caption: {
          en: 'Part of the UPG volunteering team.',
          ro: 'O parte din echipa de voluntari UPG.',
        },
      },
      {
        src: `${IMG}/robotics-summer-fest-2025/booth.webp`,
        type: 'photo',
        alt: {
          en: 'UPG booth with robotics projects, a solar panel and electrical engineering demonstrations at Robotics Summer Fest',
          ro: 'Standul UPG cu proiecte de robotică, un panou solar și demonstrații de inginerie electrică la Robotics Summer Fest',
        },
        caption: {
          en: 'The UPG booth with robotics and electrical engineering projects.',
          ro: 'Standul UPG cu proiecte de robotică și inginerie electrică.',
        },
      },
      {
        src: `${IMG}/robotics-summer-fest-2025/hard-hat.webp`,
        type: 'photo',
        alt: {
          en: 'Kerven wearing a blue UPG hard hat at the Robotics Summer Fest stand',
          ro: 'Kerven purtând o cască albastră UPG la standul Robotics Summer Fest',
        },
        caption: {
          en: 'At the Robotics Summer Fest stand.',
          ro: 'La standul Robotics Summer Fest.',
        },
      },
    ],
  },
  {
    id: 'stiintescu-fest-2026',
    title: {
      en: 'Științescu Fest 2026 — STEM Volunteering',
      ro: 'Științescu Fest 2026 — voluntariat STEM',
    },
    category: { en: 'STEM volunteering', ro: 'Voluntariat STEM' },
    location: { en: 'Ploiești, Romania', ro: 'Ploiești, România' },
    date: { en: '6–7 June 2026', ro: '6–7 iunie 2026' },
    organization: {
      en: 'Prahova Community Foundation — Științescu Prahova, in partnership with the Petroleum-Gas University of Ploiești',
      ro: 'Fundația Comunitară Prahova — Științescu Prahova, în parteneriat cu Universitatea Petrol-Gaze din Ploiești',
    },
    description: {
      en: 'Volunteered for two days at Științescu Fest 2026, supporting the STEM educational stands coordinated by the Department of Informatics, Information Technology, Mathematics and Physics (ITIMF).',
      ro: 'Am fost voluntar două zile la Științescu Fest 2026, sprijinind standurile educaționale STEM coordonate de Departamentul de Informatică, Tehnologia Informației, Matematică și Fizică (ITIMF).',
    },
    role: {
      en: 'Helped set up and organise the demonstration stands, guided participants and explained the experimental activities under teacher coordination, communicated with pupils, children, parents and visitors, and helped collect and inventory materials after the activities.',
      ro: 'Am sprijinit amenajarea și organizarea standurilor demonstrative, am îndrumat participanții și am explicat activitățile experimentale sub coordonarea cadrelor didactice, am comunicat cu elevii, copiii, părinții și vizitatorii și am sprijinit strângerea și inventarierea materialelor după activități.',
    },
    skills: {
      en: ['STEM education', 'Event logistics', 'Technical demonstration', 'Communication', 'Teamwork'],
      ro: ['Educație STEM', 'Logistică de eveniment', 'Demonstrație tehnică', 'Comunicare', 'Lucru în echipă'],
    },
    cover: `${IMG}/stiintescu-fest-2026/cover.webp`,
    coverAlt: {
      en: 'Two UPG volunteers standing beside large blue UPG letters at an outdoor festival in Ploiești',
      ro: 'Doi voluntari UPG lângă literele mari albastre UPG la un festival în aer liber din Ploiești',
    },
    media: [
      {
        src: `${IMG}/stiintescu-fest-2026/upg-street.webp`,
        type: 'photo',
        alt: {
          en: 'Two UPG volunteers standing beside large blue UPG letters at an outdoor festival in Ploiești',
          ro: 'Doi voluntari UPG lângă literele mari albastre UPG la un festival în aer liber din Ploiești',
        },
        caption: {
          en: 'Științescu Fest 2026 in Ploiești.',
          ro: 'Științescu Fest 2026 la Ploiești.',
        },
      },
      {
        src: `${IMG}/stiintescu-fest-2026/festival-wristband.webp`,
        type: 'photo',
        alt: {
          en: 'Hand holding an orange Științescu Fest wristband with festival tents and UPG letters in the background',
          ro: 'Mână care ține o brățară portocalie Științescu Fest, cu corturi de festival și literele UPG în fundal',
        },
        caption: {
          en: 'Festival wristband at Științescu Fest 2026.',
          ro: 'Brățara festivalului Științescu Fest 2026.',
        },
      },
      {
        src: `${IMG}/stiintescu-fest-2026/certificate.webp`,
        type: 'certificate',
        alt: {
          en: 'Adeverință de voluntariat for Kerven Hemrayev at Științescu Fest 2026, issued by the Petroleum-Gas University of Ploiești',
          ro: 'Adeverință de voluntariat pentru Kerven Hemrayev la Științescu Fest 2026, emisă de Universitatea Petrol-Gaze din Ploiești',
        },
        caption: {
          en: 'Certificate of volunteering — Științescu Fest 2026, Ploiești, 6–7 June 2026.',
          ro: 'Adeverință de voluntariat — Științescu Fest 2026, Ploiești, 6–7 iunie 2026.',
        },
      },
    ],
  },
  {
    id: 'educational-outreach-event',
    title: {
      en: 'Educational Outreach Event — UPG',
      ro: 'Eveniment de promovare educațională — UPG',
    },
    category: { en: 'University volunteering', ro: 'Voluntariat universitar' },
    location: { en: 'Ploiești, Romania', ro: 'Ploiești, România' },
    date: { en: 'TODO: date to confirm', ro: 'TODO: data de confirmat' },
    organization: {
      en: 'Petroleum-Gas University of Ploiești (UPG)',
      ro: 'Universitatea Petrol-Gaze din Ploiești (UPG)',
    },
    description: {
      en: 'Represented Petroleum-Gas University of Ploiești at an educational outreach event, introducing families and prospective students to the university, its engineering faculties and career opportunities in automation, electrical engineering and robotics.',
      ro: 'Am reprezentat Universitatea Petrol-Gaze din Ploiești la un eveniment de promovare educațională, prezentând familiilor și viitorilor studenți universitatea, facultățile de inginerie și oportunitățile de carieră în automatică, inginerie electrică și robotică.',
    },
    role: {
      en: 'University representative — introduced families and prospective students to the university, its engineering faculties and career opportunities.',
      ro: 'Reprezentant universitar — am prezentat familiilor și viitorilor studenți universitatea, facultățile de inginerie și oportunitățile de carieră.',
    },
    skills: {
      en: ['University Representation', 'Engineering', 'Communication', 'Public Speaking', 'Educational Outreach'],
      ro: ['Reprezentare universitară', 'Inginerie', 'Comunicare', 'Vorbire în public', 'Promovare educațională'],
    },
    cover: `${IMG}/educational-outreach-event/cover.webp`,
    coverAlt: {
      en: 'Group of children, families, students and teachers around a table with engineering demonstrations at a UPG educational outreach event',
      ro: 'Grup de copii, familii, studenți și profesori în jurul unei mese cu demonstrații de inginerie la un eveniment de promovare educațională UPG',
    },
    media: [
      {
        src: `${IMG}/educational-outreach-event/group.webp`,
        type: 'photo',
        alt: {
          en: 'Group of children, families, students and teachers around a table with engineering demonstrations at a UPG educational outreach event',
          ro: 'Grup de copii, familii, studenți și profesori în jurul unei mese cu demonstrații de inginerie la un eveniment de promovare educațională UPG',
        },
        caption: {
          en: 'Families, children and UPG volunteers at the educational outreach event.',
          ro: 'Familii, copii și voluntari UPG la evenimentul de promovare educațională.',
        },
      },
      {
        src: `${IMG}/educational-outreach-event/wind-turbines.webp`,
        type: 'photo',
        alt: {
          en: 'Children and students interacting with wind turbine models, solar panels and electronics at a UPG demonstration table',
          ro: 'Copii și studenți interacționând cu machete de turbine eoliene, panouri solare și electronice la o masă de demonstrație UPG',
        },
        caption: {
          en: 'Wind turbine models, solar panels and electronics demonstrations.',
          ro: 'Machete de turbine eoliene, panouri solare și demonstrații de electronică.',
        },
      },
      {
        src: `${IMG}/educational-outreach-event/atrium.webp`,
        type: 'photo',
        alt: {
          en: 'Large group of UPG volunteers, teachers and visitors posing together in the university atrium',
          ro: 'Grup mare de voluntari UPG, profesori și vizitatori pozând împreună în atriumul universității',
        },
        caption: {
          en: 'UPG volunteers, teachers and visitors at the outreach event.',
          ro: 'Voluntari UPG, profesori și vizitatori la evenimentul de promovare.',
        },
      },
    ],
  },
  {
    id: 'creative-upcycling-hungary-2026',
    title: {
      en: 'Creative Upcycling & Sustainability',
      ro: 'Upcycling creativ și sustenabilitate',
    },
    category: { en: 'International volunteering', ro: 'Voluntariat internațional' },
    location: { en: 'Hásságy, Hungary', ro: 'Hásságy, Ungaria' },
    date: { en: '16–29 April 2026', ro: '16–29 aprilie 2026' },
    organization: { en: 'Ökográf Association', ro: 'Asociația Ökográf' },
    description: {
      en: 'Completed a two-week international environmental volunteering and practical training programme organized by the Ökográf Association.',
      ro: 'Am finalizat un program internațional de voluntariat de mediu și formare practică de două săptămâni, organizat de Asociația Ökográf.',
    },
    role: {
      en: 'Led group activities, coordinated workshop tasks and explored creative ways to reuse materials and promote sustainability. Prepared and delivered educational workshops for different age groups and shared environmental practices with the local community.',
      ro: 'Am coordonat activități de grup, sarcini de atelier și modalități creative de reutilizare a materialelor și promovare a sustenabilității. Am pregătit și susținut ateliere educaționale pentru diferite grupe de vârstă și am împărtășit practici de mediu cu comunitatea locală.',
    },
    skills: {
      en: ['Creative Upcycling', 'Sustainability', 'Workshop Leadership', 'Group Facilitation', 'Environmental Education'],
      ro: ['Upcycling creativ', 'Sustenabilitate', 'Coordonare de ateliere', 'Facilitare de grup', 'Educație ecologică'],
    },
    cover: `${IMG}/creative-upcycling-hungary-2026/cover.webp`,
    coverAlt: {
      en: 'Participants working on creative upcycling crafts at an outdoor table in Hásságy, Hungary',
      ro: 'Participanți care lucrează la activități creative de upcycling la o masă în aer liber în Hásságy, Ungaria',
    },
    media: [
      {
        src: `${IMG}/creative-upcycling-hungary-2026/upcycling-workshop.webp`,
        type: 'photo',
        alt: {
          en: 'Participants working on creative upcycling crafts at an outdoor table in Hásságy, Hungary',
          ro: 'Participanți care lucrează la activități creative de upcycling la o masă în aer liber în Hásságy, Ungaria',
        },
        caption: {
          en: 'Creative upcycling workshop in Hásságy.',
          ro: 'Atelier de upcycling creativ la Hásságy.',
        },
      },
      {
        src: `${IMG}/creative-upcycling-hungary-2026/group-activity.webp`,
        type: 'photo',
        alt: {
          en: 'Group of volunteers with sticky notes on their foreheads during a team activity in a Hungarian town square',
          ro: 'Grup de voluntari cu notițe lipite pe frunte în timpul unei activități de echipă într-o piață din Ungaria',
        },
        caption: {
          en: 'Team activity during the volunteering programme.',
          ro: 'Activitate de echipă din timpul programului de voluntariat.',
        },
      },
      {
        src: `${IMG}/creative-upcycling-hungary-2026/group-trip.webp`,
        type: 'photo',
        alt: {
          en: 'Volunteers posing in front of a large cathedral during the programme in Hungary',
          ro: 'Voluntari pozând în fața unei catedrale mari în timpul programului din Ungaria',
        },
        caption: {
          en: 'Group visit during the programme in Hungary.',
          ro: 'Vizită de grup în timpul programului din Ungaria.',
        },
      },
      {
        src: `${IMG}/creative-upcycling-hungary-2026/certificate.webp`,
        type: 'certificate',
        alt: {
          en: 'Certificate of Participation for Kerven Hemrayev — Creative Upcycling Workshop Leadership, Ökográf Association',
          ro: 'Certificat de participare pentru Kerven Hemrayev — Creative Upcycling Workshop Leadership, Asociația Ökográf',
        },
        caption: {
          en: 'Certificate of Participation — Creative Upcycling Workshop Leadership (20 hours), Ökográf Association, 29 April 2026.',
          ro: 'Certificat de participare — Creative Upcycling Workshop Leadership (20 de ore), Asociația Ökográf, 29 aprilie 2026.',
        },
      },
    ],
  },
  {
    id: 'cultural-diversity-conference-2025',
    title: {
      en: 'Diversitate Culturală în Spațiul Academic — International Conference',
      ro: 'Diversitate culturală în spațiul academic — conferință internațională',
    },
    category: { en: 'Community & academic activity', ro: 'Activitate comunitară și academică' },
    location: { en: 'Ploiești, Romania', ro: 'Ploiești, România' },
    date: { en: '10–11 April 2025', ro: '10–11 aprilie 2025' },
    organization: {
      en: 'Petroleum-Gas University of Ploiești (UPG)',
      ro: 'Universitatea Petrol-Gaze din Ploiești (UPG)',
    },
    description: {
      en: 'Participated in the 5th edition of the International Conference “Diversitate Culturală în Spațiul Academic” (Cultural Diversity in Academic Space), focused on developing oral and written communication skills.',
      ro: 'Am participat la ediția a V-a a conferinței internaționale „Diversitate culturală în spațiul academic”, axată pe dezvoltarea competențelor de comunicare orală și scrisă.',
    },
    role: {
      en: 'Participant — 5th edition of the international conference at UPG Ploiești.',
      ro: 'Participant — ediția a V-a a conferinței internaționale de la UPG Ploiești.',
    },
    skills: {
      en: ['Communication', 'Cultural Diversity', 'Academic Participation'],
      ro: ['Comunicare', 'Diversitate culturală', 'Participare academică'],
    },
    cover: `${IMG}/cultural-diversity-conference-2025/cover.webp`,
    coverAlt: {
      en: 'Diploma of participation at the International Conference Diversitate Culturală în Spațiul Academic, 5th edition, UPG Ploiești',
      ro: 'Diplomă de participare la conferința internațională Diversitate culturală în spațiul academic, ediția a V-a, UPG Ploiești',
    },
    media: [
      {
        src: `${IMG}/cultural-diversity-conference-2025/diploma.webp`,
        type: 'certificate',
        alt: {
          en: 'Diploma of participation for Kerven Hemrayev at the International Conference Diversitate Culturală în Spațiul Academic, 5th edition, UPG Ploiești',
          ro: 'Diplomă de participare pentru Kerven Hemrayev la conferința internațională Diversitate culturală în spațiul academic, ediția a V-a, UPG Ploiești',
        },
        caption: {
          en: 'Diploma of participation — 5th edition, UPG Ploiești, 10–11 April 2025.',
          ro: 'Diplomă de participare — ediția a V-a, UPG Ploiești, 10–11 aprilie 2025.',
        },
      },
    ],
  },
];

export interface VolunteeringUi {
  eyebrow: string;
  title: string;
  intro: string;
  viewGallery: string;
  openLabel: string;
  back: string;
  close: string;
  prev: string;
  next: string;
  about: string;
  role: string;
  skills: string;
  media: string;
  organization: string;
  location: string;
  date: string;
  certificate: string;
  photo: string;
  gallery: string;
}

export const VOLUNTEERING_UI: Record<Lang, VolunteeringUi> = {
  en: {
    eyebrow: 'Community',
    title: 'Volunteering & Community Activities',
    intro:
      'University outreach, STEM education, international volunteering and community events I have taken part in. Open any card to explore its photos and certificates.',
    viewGallery: 'View gallery',
    openLabel: 'Open volunteering experience',
    back: 'Back to volunteering',
    close: 'Close',
    prev: 'Previous image',
    next: 'Next image',
    about: 'About the activity',
    role: 'Role & responsibilities',
    skills: 'Skills',
    media: 'Photos & certificates',
    organization: 'Organisation',
    location: 'Location',
    date: 'Date',
    certificate: 'Certificate',
    photo: 'Photo',
    gallery: 'Image gallery',
  },
  ro: {
    eyebrow: 'Comunitate',
    title: 'Voluntariat și activități comunitare',
    intro:
      'Activări universitare, educație STEM, voluntariat internațional și evenimente comunitare la care am participat. Deschide orice card pentru a explora fotografiile și certificatele.',
    viewGallery: 'Vezi galeria',
    openLabel: 'Deschide experiența de voluntariat',
    back: 'Înapoi la voluntariat',
    close: 'Închide',
    prev: 'Imaginea anterioară',
    next: 'Imaginea următoare',
    about: 'Despre activitate',
    role: 'Rol și responsabilități',
    skills: 'Competențe',
    media: 'Fotografii și certificate',
    organization: 'Organizație',
    location: 'Locație',
    date: 'Data',
    certificate: 'Certificat',
    photo: 'Fotografie',
    gallery: 'Galerie de imagini',
  },
};
