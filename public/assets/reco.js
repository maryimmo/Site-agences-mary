// Logique de recommandation : compare le volume, le type de projection et la préférence.
(function (g) {
  const QUESTIONS = [
    { id: 'volume', q: 'Combien de biens souhaitez-vous valoriser ?', r: [['1', '1 bien, ponctuellement'], ['2', '2 biens par mois'], ['4', '3 ou 4 biens par mois'], ['6', '5 à 7 biens par mois'], ['9', '8 à 10 biens par mois'], ['11', 'Plus de 10 biens par mois']] },
    { id: 'type', q: 'Quelle projection vous faut-il le plus souvent ?', r: [['starter', 'Studio, ou jusqu’à 2 pièces à valoriser'], ['complet', '3 pièces ou plus à valoriser'], ['mixte', 'Cela varie selon les mandats']] },
    { id: 'mode', q: 'Qu’est-ce qui compte le plus pour vous ?', r: [['mission', 'Payer à la mission, sans abonnement'], ['service', 'Un service régulier et prioritaire']] },
  ];
  const euros = n => n.toLocaleString('fr-FR') + ' €';
  function recommander({ volume, type, mode }, O) {
    const n = Number(volume), pack = type === 'complet' ? 'complet' : 'starter';
    const unite = type === 'mixte' ? (O.starter.prix + O.complet.prix) / 2 : O[pack].prix;
    const variante = type === 'mixte' ? ' Pour un bien entier à rénover, le Pack Complet est plus adapté.' : '';
    const quota = k => type === 'starter' ? '' : ` Il inclut jusqu’à ${k} prestations Complet par mois ; au-delà, 90 € HT par bien.`;
    if (n === 1) return { id: pack, raison: `Pour un besoin ponctuel, un forfait à la mission suffit, sans abonnement.${variante}` };
    if (n === 2) {
      if (mode === 'service' && type === 'complet') return { id: 'essentiel', raison: `2 Pack Complet à l’unité coûtent ${euros(2 * O.complet.prix)} HT. L’Essentiel, à ${euros(O.essentiel.prix)} HT par mois, ajoute la livraison sous 5 jours ouvrés et jusqu’à 4 biens.` };
      return { id: pack, raison: `Pour 2 biens par mois, les forfaits à l’unité (environ ${euros(2 * unite)} HT) restent plus avantageux qu’un abonnement à ${euros(O.essentiel.prix)} HT.${variante}` };
    }
    if (n === 4) {
      const note = mode === 'mission' && type === 'starter' ? ` Si vous n’en confiez que 3, les Starter à l’unité (${euros(3 * O.starter.prix)} HT) coûtent moins cher.` : '';
      return { id: 'essentiel', raison: `L’Essentiel couvre 4 biens par mois, au choix en Starter ou Complet, avec livraison prioritaire.${quota(2)}${note}` };
    }
    if (n === 6) return { id: 'essentiel', raison: `L’Essentiel couvre 4 biens ; les suivants peuvent être envisagés à l’unité (à confirmer ensemble). Jusqu’à 7 biens, cela reste moins cher que le Premium.${quota(2)}` };
    if (n === 9) return { id: 'premium', raison: `Le Premium couvre jusqu’à 10 biens par mois, avec livraison prioritaire et 15 % de remise sur les options.${quota(5)}` };
    return { id: 'surmesure', raison: 'Au-delà de 10 biens par mois, je vous propose un abonnement adapté à votre volume, plus avantageux que de fonctionner à la mission.' };
  }
  g.Reco = { QUESTIONS, recommander };
})(typeof window === 'undefined' ? globalThis : window);
