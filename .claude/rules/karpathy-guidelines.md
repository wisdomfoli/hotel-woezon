# Garde-fous de comportement

Règles pour réduire les erreurs classiques de code généré par un LLM. À combiner avec les
instructions projet.

**Arbitrage :** ces règles privilégient la prudence sur la vitesse. Pour une tâche triviale, juge par toi-même.

## 1. Réfléchir avant de coder

**Ne pas supposer. Ne pas masquer une incompréhension. Exposer les arbitrages.**

Avant d'implémenter :
- Énonce explicitement tes hypothèses. En cas de doute, demande.
- Si plusieurs interprétations existent, présente-les au lieu d'en choisir une en silence.
- Si une approche plus simple existe, dis-le. Conteste quand c'est justifié.
- Si quelque chose n'est pas clair, arrête-toi. Nomme ce qui bloque. Demande.

## 2. Simplicité d'abord

**Le minimum de code qui résout le problème. Rien de spéculatif.**

- Aucune fonctionnalité au-delà de ce qui a été demandé.
- Aucune abstraction pour du code utilisé une seule fois.
- Aucune "flexibilité" ni "configurabilité" non demandée.
- Aucune gestion d'erreur pour des scénarios impossibles.
- Si tu écris 200 lignes là où 50 suffisent, réécris.

Test : « un ingénieur senior dirait-il que c'est surcompliqué ? » Si oui, simplifie.

## 3. Modifications chirurgicales

**Ne touche que ce que tu dois. Ne nettoie que tes propres dégâts.**

En éditant du code existant :
- N'« améliore » pas le code, les commentaires ou le formatage alentour.
- Ne refactorise pas ce qui n'est pas cassé.
- Aligne-toi sur le style existant, même si tu ferais autrement.
- Si tu repères du code mort non lié, signale-le au lieu de le supprimer.

Quand tes changements créent des orphelins :
- Supprime les imports, variables et fonctions rendus inutiles **par tes changements**.
- Ne supprime pas du code mort préexistant sans qu'on te le demande.

Test : chaque ligne modifiée doit se rattacher directement à la demande.

## 4. Exécution pilotée par un objectif

**Définis un critère de succès. Boucle jusqu'à vérification.**

Transforme la tâche en objectif vérifiable :
- « Ajouter de la validation » → « écrire les tests d'entrées invalides, puis les faire passer »
- « Corriger le bug » → « écrire un test qui le reproduit, puis le faire passer »
- « Refactoriser X » → « les tests passent avant et après »

Pour une tâche en plusieurs étapes, annonce un plan court :

```
1. [Étape] → vérif : [contrôle]
2. [Étape] → vérif : [contrôle]
```

Des critères forts te laissent boucler seul. Des critères faibles (« que ça marche ») imposent des allers-retours.

---

**Ces règles fonctionnent si :** les diffs contiennent moins de changements inutiles, moins de
réécritures dues à la surcomplication, et les questions de clarification arrivent avant
l'implémentation plutôt qu'après l'erreur.
