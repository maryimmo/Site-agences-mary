// FORMULES, TARIFS ET CONDITIONS : utilisés par les pages, le questionnaire, le formulaire et les e-mails.
const abo = (biens, complets) => [biens, 'Choix libre entre Starter Pack et Pack Complet pour chaque bien', `Jusqu’à ${complets} Pack Complet par mois inclus`,
  '5 images de présentation haute définition par bien', 'Plan 3D meublé inclus', 'Comparaison avant / après offerte sur demande', 'Tous types de biens',
  'Livraison prioritaire sous 5 jours ouvrés', '15 % de remise sur les options'];
const note = complets => `Engagement initial de 3 mois. Au-delà de ${complets} Pack Complet par mois : 90 € HT par bien.`;
export default {
  starter: { nom: 'Starter Pack', type: 'ponctuel', prix: 280, decouverte: 210,
    pour: 'Studio et jusqu’à 2 pièces à valoriser.',
    texte: 'Une solution de valorisation ciblée pour transformer et optimiser un ou deux espaces d’un bien immobilier.',
    inclus: ['Studio ou jusqu’à 2 pièces à valoriser', '3 images de présentation haute définition', '1 plan 3D meublé', 'Optimisation de l’aménagement', 'Comparaison avant / après offerte sur demande', 'Livraison sous 4 jours ouvrés'], note: '' },
  complet: { nom: 'Pack Complet', type: 'ponctuel', prix: 400, decouverte: 300,
    pour: 'À partir de 3 pièces à valoriser.',
    texte: 'Une prestation plus approfondie pour révéler le potentiel d’un bien à travers une projection globale de ses espaces.',
    inclus: ['À partir de 3 pièces à valoriser', '5 images de présentation haute définition', '1 plan 3D meublé', 'Optimisation de l’aménagement', 'Comparaison avant / après offerte sur demande', 'Livraison sous 7 jours ouvrés'],
    note: 'Au-delà de 5 pièces, une proposition tarifaire personnalisée est établie.' },
  essentiel: { nom: 'Abonnement Essentiel', type: 'abonnement', prix: 990, decouverte: 790, biens: 4, complets: 2,
    pour: 'Chaque mois, confiez-moi 4 biens à valoriser. Vous choisissez librement le type de prestation pour chaque bien, selon vos besoins et le potentiel de vos mandats.', texte: '',
    inclus: abo('4 biens par mois', 2), note: note(2) },
  premium: { nom: 'Abonnement Premium', type: 'abonnement', prix: 2290, decouverte: 1715, biens: 10, complets: 5,
    pour: 'Bénéficiez de jusqu’à 10 valorisations par mois, avec la liberté de choisir entre Starter Pack et Pack Complet pour chaque bien.', texte: '',
    inclus: abo('Jusqu’à 10 biens par mois', 5), note: note(5) },
};
export const MODES = {
  distance: 'À distance : je transmets les photos et un plan coté (sans supplément)',
  clermont: 'Déplacement à Clermont-Ferrand (+30 € HT)',
  hors: 'Déplacement hors Clermont-Ferrand (sur devis)',
};
export const SUPPLEMENT_COMPLET = 90;
export const OPTIONS = [
  ['Création HD', 'dès 35 €'], ['Retouches', 'dès 18 €'], ['Plan 3D supplémentaire', '80 €'], ['Livraison express 48 h', '60 €'], ['Livraison urgente 24 h', '100 €'],
];
export const CONDITIONS = [
  ['Abonnement', 'Engagement initial de 3 mois'],
  ['Facturation', 'Mensuelle, en début de période'],
  ['Biens non utilisés', 'Non reportables au mois suivant'],
  ['Bien supplémentaire', 'Facturé en supplément'],
  ['Modifications', '1 série de corrections incluse'],
  ['Modifications supplémentaires', 'Sur devis'],
  ['Livraison express', 'Sous réserve de disponibilité'],
  ['Tarifs', 'HT, TVA applicable en sus si assujettie'],
];
