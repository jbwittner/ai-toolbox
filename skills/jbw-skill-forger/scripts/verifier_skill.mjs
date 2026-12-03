#!/usr/bin/env node
// Validateur de skills au format agentskills.io pour le plugin ai-toolbox.
// Aucune dépendance : Node >= 20 uniquement.
//
// Utilisation : node verifier_skill.mjs <dossier-skill>... [--strict] [--convention <fichier>]

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CLES_STANDARD = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);
const LONGUEUR_MAX_NOM = 64;
const LONGUEUR_MAX_DESCRIPTION = 1024;
const LONGUEUR_MIN_DESCRIPTION = 80;
const LONGUEUR_MAX_COMPATIBILITE = 500;
const LIGNES_MAX_CORPS = 500;
const MIN_CAS_PAR_TYPE = 2;
// Écrit en échappement pour que ce fichier ne contienne pas le caractère qu'il interdit.
const TIRET_CADRATIN = '\u2014';
const MAX_LIGNES_SIGNALEES = 10;
const DOSSIERS_ANNEXES = ['references', 'modeles', 'scripts', 'tests', 'assets'];
const DOSSIERS_A_CITER = ['references', 'modeles'];

// Marqueurs indiquant des situations de déclenchement dans la description.
const MARQUEURS_DECLENCHEMENT = /(à utiliser (quand|lorsqu|si|pour)|utiliser (quand|lorsqu)|quand l['’]utilisateur|lorsqu['’]|lorsque|dès que|si l['’]utilisateur|use when)/i;
const TERMES_VAGUES = [
  'divers', 'diverses', 'trucs', 'choses', 'etc.', 'et autres', 'aide générale', 'tout type de',
  "n'importe quel", 'n’importe quel', 'utilitaire générique', 'tâches générales', 'multi-usage',
];
// Noms d'outils propres à une plateforme, détectés uniquement entre accents graves.
const OUTILS_PLATEFORME = new Set([
  'Bash', 'Read', 'Write', 'Edit', 'MultiEdit', 'Grep', 'Glob', 'LS', 'WebFetch', 'WebSearch',
  'TodoWrite', 'Task', 'Agent', 'NotebookEdit', 'AskUserQuestion', 'Skill',
  'str_replace_editor', 'str_replace_based_edit_tool', 'run_in_terminal', 'apply_patch', 'read_file',
  'create_file', 'replace_string_in_file', 'insert_edit_into_file', 'semantic_search', 'file_search',
  'grep_search', 'fetch_webpage', 'terminal', 'execute_code', 'skill_view', 'skill_manage',
]);

// ---------------------------------------------------------------------------
// Analyseur YAML minimal (sous-ensemble utile aux front matters de skills)
// ---------------------------------------------------------------------------

class ErreurYaml extends Error {
  constructor(message, ligne) {
    super(`ligne ${ligne} : ${message}`);
  }
}

function analyserYaml(source, decalage) {
  const lignes = source.split(/\r?\n/);
  let i = 0;
  const indentation = (l) => l.match(/^ */)[0].length;
  const ignorable = (l) => /^\s*(#.*)?$/.test(l);
  const numero = () => i + decalage;
  const sauter = () => { while (i < lignes.length && ignorable(lignes[i])) i++; };

  function scalaire(brut, ln) {
    let v = brut.trim();
    if (v === '') return null;
    if (v.startsWith('"')) {
      const m = v.match(/^"((?:[^"\\]|\\.)*)"\s*(#.*)?$/);
      if (!m) throw new ErreurYaml('chaîne entre guillemets doubles mal fermée', ln);
      try { return JSON.parse(`"${m[1]}"`); } catch { throw new ErreurYaml('séquence d’échappement invalide', ln); }
    }
    if (v.startsWith("'")) {
      const m = v.match(/^'((?:[^']|'')*)'\s*(#.*)?$/);
      if (!m) throw new ErreurYaml('chaîne entre guillemets simples mal fermée', ln);
      return m[1].replace(/''/g, "'");
    }
    if (v.startsWith('[')) {
      const m = v.match(/^\[(.*)\]\s*(#.*)?$/);
      if (!m) throw new ErreurYaml('liste en ligne mal fermée', ln);
      if (m[1].trim() === '') return [];
      return m[1].split(',').map((e) => scalaire(e, ln));
    }
    if (v.startsWith('{')) throw new ErreurYaml('mappage en ligne « {…} » non pris en charge', ln);
    const commentaire = v.search(/\s#/);
    if (commentaire >= 0) v = v.slice(0, commentaire).trim();
    if (/^[&*!%@`|>]/.test(v)) throw new ErreurYaml(`valeur commençant par « ${v[0]} » : mettre la valeur entre guillemets`, ln);
    if (/:\s/.test(v) || v.endsWith(':')) {
      throw new ErreurYaml('« : » non protégé dans une valeur : mettre la valeur entre guillemets', ln);
    }
    if (v === 'true') return true;
    if (v === 'false') return false;
    if (v === 'null' || v === '~') return null;
    if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
    return v;
  }

  function blocTexte(indicateur, indentParent) {
    const style = indicateur[0];
    const coupe = indicateur.includes('-') ? '-' : indicateur.includes('+') ? '+' : '';
    const contenu = [];
    let indentBloc = null;
    while (i < lignes.length) {
      const l = lignes[i];
      if (/^\s*$/.test(l)) { contenu.push(''); i++; continue; }
      const ind = indentation(l);
      if (ind <= indentParent) break;
      if (indentBloc === null) indentBloc = ind;
      if (ind < indentBloc) throw new ErreurYaml('indentation incohérente dans un bloc de texte', numero());
      contenu.push(l.slice(indentBloc));
      i++;
    }
    let finales = 0;
    while (contenu.length && contenu[contenu.length - 1] === '') { contenu.pop(); finales++; }
    let texte;
    if (style === '|') {
      texte = contenu.join('\n');
    } else {
      texte = '';
      for (const l of contenu) {
        if (l === '') texte += '\n';
        else if (texte === '' || texte.endsWith('\n')) texte += l;
        else texte += ` ${l}`;
      }
    }
    if (texte === '') return '';
    if (coupe === '-') return texte;
    if (coupe === '+') return texte + '\n'.repeat(finales + 1);
    return `${texte}\n`;
  }

  function liste(indent) {
    const tableau = [];
    for (;;) {
      sauter();
      if (i >= lignes.length) break;
      const l = lignes[i];
      const ind = indentation(l);
      if (ind < indent) break;
      if (ind > indent) throw new ErreurYaml('indentation inattendue dans une liste', numero());
      const t = l.slice(ind);
      if (!t.startsWith('-')) break;
      const m = t.match(/^-(?:\s+(.*))?$/);
      if (!m) throw new ErreurYaml(`élément de liste non reconnu : « ${t} »`, numero());
      const v = (m[1] ?? '').trim();
      if (v === '') throw new ErreurYaml('élément de liste vide ou imbriqué non pris en charge', numero());
      if (/^[^"'\s][^:]*:(\s|$)/.test(v)) throw new ErreurYaml('liste de mappages non prise en charge', numero());
      tableau.push(scalaire(v, numero()));
      i++;
    }
    return tableau;
  }

  function table(indent) {
    const objet = {};
    for (;;) {
      sauter();
      if (i >= lignes.length) break;
      const l = lignes[i];
      if (/^\s*\t/.test(l) || /^ *\t/.test(l)) throw new ErreurYaml('tabulation interdite dans l’indentation', numero());
      const ind = indentation(l);
      if (ind < indent) break;
      if (ind > indent) throw new ErreurYaml('indentation inattendue', numero());
      const m = l.slice(ind).match(/^([A-Za-z0-9_][\w.-]*|"[^"]+"|'[^']+')\s*:(?:\s+(.*))?$/);
      if (!m) throw new ErreurYaml(`ligne non reconnue : « ${l.trim()} »`, numero());
      const cle = m[1].replace(/^["']|["']$/g, '');
      if (Object.hasOwn(objet, cle)) throw new ErreurYaml(`clé dupliquée « ${cle} »`, numero());
      const reste = (m[2] ?? '').trim();
      const ln = numero();
      i++;
      if (/^[|>][-+]?\s*(#.*)?$/.test(reste)) {
        objet[cle] = blocTexte(reste, ind);
      } else if (reste === '' || reste.startsWith('#')) {
        sauter();
        const suivante = lignes[i];
        if (suivante !== undefined && indentation(suivante) > ind) {
          const t = suivante.trim();
          objet[cle] = t === '-' || t.startsWith('- ') ? liste(indentation(suivante)) : table(indentation(suivante));
        } else if (suivante !== undefined && indentation(suivante) === ind && /^-(\s|$)/.test(suivante.trim())) {
          objet[cle] = liste(ind);
        } else {
          objet[cle] = null;
        }
      } else {
        objet[cle] = scalaire(reste, ln);
      }
    }
    return objet;
  }

  return table(0);
}

// ---------------------------------------------------------------------------
// Vérifications
// ---------------------------------------------------------------------------

function extraireFrontMatter(texte) {
  const lignes = texte.replace(/^﻿/, '').split(/\r?\n/);
  if (lignes[0] !== '---') return null;
  const fin = lignes.indexOf('---', 1);
  if (fin === -1) return null;
  return {
    yaml: lignes.slice(1, fin).join('\n'),
    corps: lignes.slice(fin + 1).join('\n'),
  };
}

function sansBlocsDeCode(texte) {
  return texte.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, '');
}

function codesEnLigne(texte) {
  return [...sansBlocsDeCode(texte).matchAll(/`([^`\n]+)`/g)].map((m) => m[1].trim());
}

function liensMarkdown(texte) {
  return [...sansBlocsDeCode(texte).matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => m[1]);
}

const contientRepere = (p) => /[<>*{}$]/.test(p);

function cheminsCites(corps) {
  const motifAnnexe = new RegExp(`^(?:\\./)?(?:${DOSSIERS_ANNEXES.join('|')})/[^\\s]+$`);
  const chemins = new Set();
  for (const code of codesEnLigne(corps)) {
    const premier = code.split(/\s+/)[0];
    if (motifAnnexe.test(premier) && !contientRepere(premier)) chemins.add(premier.replace(/^\.\//, ''));
  }
  for (const lien of liensMarkdown(corps)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(lien) || lien.startsWith('#') || contientRepere(lien)) continue;
    chemins.add(decodeURI(lien.split('#')[0]).replace(/^\.\//, ''));
  }
  chemins.delete('');
  return [...chemins];
}

function listerFichiers(dossier) {
  if (!existsSync(dossier)) return [];
  return readdirSync(dossier, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => path.join(e.parentPath ?? e.path, e.name));
}

// Convention : <prefixe><domaine>-<verbe>[-<objet>], domaine et verbe pris dans un vocabulaire fermé.
function verifierConvention(nom, convention, erreur) {
  const { prefixe, domaines, verbes, source } = convention;
  if (!nom.startsWith(prefixe)) {
    erreur('name', `« ${nom} » ne commence pas par le préfixe « ${prefixe} »`);
    return;
  }
  const segments = nom.slice(prefixe.length).split('-').filter(Boolean);
  const format = `${prefixe}<domaine>-<verbe>[-<objet>]`;
  if (segments.length < 2) {
    erreur('name', `« ${nom} » ne suit pas le format ${format}`);
    return;
  }
  const [domaine, verbe] = segments;
  if (!Object.hasOwn(domaines, domaine)) {
    erreur('name', `domaine « ${domaine} » hors vocabulaire (${Object.keys(domaines).join(', ')}) ; `
      + `pour en ajouter un, compléter ${source}`);
  }
  if (!Object.hasOwn(verbes, verbe)) {
    const indice = Object.hasOwn(domaines, verbe) && Object.hasOwn(verbes, domaine) ? ' (domaine et verbe inversés ?)' : '';
    erreur('name', `verbe « ${verbe} » hors vocabulaire${indice} (${Object.keys(verbes).join(', ')}) ; `
      + `pour en ajouter un, compléter ${source}`);
  }
}

function chargerConvention(chemin) {
  let brut;
  try {
    brut = JSON.parse(readFileSync(chemin, 'utf8'));
  } catch (e) {
    throw new Error(`fichier de convention illisible (${chemin}) : ${e.message}`);
  }
  const mot = /^[a-z0-9]+$/;
  const problemes = [];
  if (typeof brut.prefixe !== 'string' || !/^[a-z0-9]+-$/.test(brut.prefixe)) {
    problemes.push('« prefixe » doit être en minuscules et finir par un tiret (ex. "jbw-")');
  }
  for (const liste of ['domaines', 'verbes']) {
    const valeur = brut[liste];
    if (typeof valeur !== 'object' || valeur === null || Array.isArray(valeur) || Object.keys(valeur).length === 0) {
      problemes.push(`« ${liste} » doit être une table non vide { "terme": "définition" }`);
      continue;
    }
    for (const [terme, definition] of Object.entries(valeur)) {
      if (!mot.test(terme)) problemes.push(`${liste} : « ${terme} » doit être un seul mot en minuscules ASCII`);
      if (typeof definition !== 'string' || definition.trim() === '') problemes.push(`${liste} : « ${terme} » sans définition`);
    }
  }
  if (problemes.length) throw new Error(`fichier de convention invalide (${chemin}) :\n  - ${problemes.join('\n  - ')}`);
  const source = path.relative(process.cwd(), chemin) || chemin;
  return { prefixe: brut.prefixe, domaines: brut.domaines, verbes: brut.verbes, source };
}

function verifierSkill(dossierSkill, convention) {
  const constats = [];
  const erreur = (champ, message) => constats.push({ niveau: 'erreur', champ, message });
  const avert = (champ, message) => constats.push({ niveau: 'avertissement', champ, message });
  const info = (champ, message) => constats.push({ niveau: 'info', champ, message });

  const racine = path.resolve(dossierSkill);
  const nomDossier = path.basename(racine);

  if (!existsSync(racine) || !statSync(racine).isDirectory()) {
    erreur('dossier', `dossier introuvable : ${dossierSkill}`);
    return constats;
  }

  // --- SKILL.md et front matter -------------------------------------------
  const cheminSkill = path.join(racine, 'SKILL.md');
  if (!existsSync(cheminSkill)) {
    erreur('SKILL.md', 'fichier SKILL.md absent (nom exact, en majuscules)');
    return constats;
  }
  const texte = readFileSync(cheminSkill, 'utf8');
  const fm = extraireFrontMatter(texte);
  if (!fm) {
    erreur('front matter', 'SKILL.md doit commencer par un bloc YAML délimité par deux lignes « --- »');
    return constats;
  }
  let meta;
  try {
    meta = analyserYaml(fm.yaml, 2);
  } catch (e) {
    erreur('front matter', `YAML invalide, ${e.message}`);
    return constats;
  }

  for (const cle of Object.keys(meta)) {
    if (!CLES_STANDARD.has(cle)) {
      avert('front matter', `clé non standard « ${cle} » : la déplacer sous « metadata »`);
    }
  }

  // --- name ---------------------------------------------------------------
  const nom = meta.name;
  if (typeof nom !== 'string' || nom.trim() === '') {
    erreur('name', 'champ « name » absent ou vide');
  } else {
    if (nom.length > LONGUEUR_MAX_NOM) erreur('name', `${nom.length} caractères (maximum ${LONGUEUR_MAX_NOM})`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(nom)) {
      erreur('name', `« ${nom} » : minuscules, chiffres et tirets uniquement, sans tiret initial, final ou double`);
    }
    if (nom !== nomDossier) erreur('name', `« ${nom} » différent du nom du dossier « ${nomDossier} »`);
    verifierConvention(nom, convention, erreur);
    if (/(anthropic|claude)/.test(nom)) avert('name', 'les mots « anthropic » et « claude » sont réservés sur certaines plateformes');
  }

  // --- description ----------------------------------------------------------
  const description = typeof meta.description === 'string' ? meta.description.trim() : meta.description;
  if (typeof description !== 'string' || description === '') {
    erreur('description', 'champ « description » absent ou vide');
  } else {
    if (description.length > LONGUEUR_MAX_DESCRIPTION) {
      erreur('description', `${description.length} caractères (maximum ${LONGUEUR_MAX_DESCRIPTION})`);
    }
    if (description.length < LONGUEUR_MIN_DESCRIPTION) {
      erreur('description', `trop courte (${description.length} caractères, minimum ${LONGUEUR_MIN_DESCRIPTION}) : dire ce que fait le skill et quand l'utiliser`);
    }
    if (/[<>]/.test(description)) erreur('description', 'chevrons « < » ou « > » interdits (rejetés par certaines plateformes)');
    if (!MARQUEURS_DECLENCHEMENT.test(description)) {
      avert('description', 'aucune situation de déclenchement explicite : ajouter « À utiliser quand… » suivi de cas concrets');
    }
    const minuscule = description.toLowerCase();
    const vagues = TERMES_VAGUES.filter((t) => minuscule.includes(t));
    if (vagues.length) avert('description', `termes vagues : ${vagues.map((t) => `« ${t} »`).join(', ')}`);
    if (/\b(je|vous)\b/i.test(description)) avert('description', 'écrire à la troisième personne (pas de « je » ni de « vous »)');
  }

  // --- autres clés standard ----------------------------------------------------
  if (meta.license !== undefined && typeof meta.license !== 'string') erreur('license', 'doit être une chaîne');
  if (meta.compatibility !== undefined) {
    if (typeof meta.compatibility !== 'string') erreur('compatibility', 'doit être une chaîne');
    else if (meta.compatibility.length > LONGUEUR_MAX_COMPATIBILITE) {
      erreur('compatibility', `${meta.compatibility.length} caractères (maximum ${LONGUEUR_MAX_COMPATIBILITE})`);
    }
  }
  if (meta.metadata !== undefined && meta.metadata !== null) {
    if (typeof meta.metadata !== 'object' || Array.isArray(meta.metadata)) {
      erreur('metadata', 'doit être une table clé → valeur');
    } else {
      for (const [cle, valeur] of Object.entries(meta.metadata)) {
        if (typeof valeur !== 'string') {
          info('metadata', `« ${cle} » n'est pas une chaîne : la norme recommande des valeurs texte (toléré)`);
        }
      }
    }
  }
  if (meta['allowed-tools'] !== undefined) {
    avert('allowed-tools', 'champ expérimental et non portable entre plateformes : à éviter');
  }

  // --- corps ------------------------------------------------------------------
  const corps = fm.corps;
  if (corps.trim() === '') {
    erreur('corps', 'le corps de SKILL.md est vide');
  } else {
    const nbLignes = corps.split(/\r?\n/).length;
    if (nbLignes > LIGNES_MAX_CORPS) {
      avert('corps', `${nbLignes} lignes (recommandé : moins de ${LIGNES_MAX_CORPS}) ; déplacer le détail dans references/`);
    }
  }

  const codes = codesEnLigne(corps);
  const outils = [...new Set(codes.filter((c) => OUTILS_PLATEFORME.has(c)))];
  if (outils.length) {
    avert('corps', `noms d'outils propres à une plateforme : ${outils.map((o) => `« ${o} »`).join(', ')} ; décrire l'action plutôt que l'outil`);
  }
  for (const code of codes) {
    const premier = code.split(/\s+/)[0];
    if (contientRepere(premier)) continue;
    if (/^(\/|~\/|[A-Za-z]:\\)/.test(premier)) {
      avert('chemins', `chemin absolu « ${premier} » : citer les chemins relativement à la racine du skill`);
    } else if (/^(\.\/)?skills\/[a-z0-9-]+\//.test(premier)) {
      avert('chemins', `chemin depuis la racine du dépôt « ${premier} » : citer les chemins relativement à la racine du skill`);
    }
  }

  // --- fichiers cités -----------------------------------------------------------
  const cites = cheminsCites(corps);
  for (const relatif of cites) {
    const absolu = path.resolve(racine, relatif);
    if (!absolu.startsWith(racine + path.sep) && absolu !== racine) {
      avert('fichiers', `« ${relatif} » sort du dossier du skill`);
      continue;
    }
    if (!existsSync(absolu)) erreur('fichiers', `fichier cité introuvable : ${relatif}`);
  }
  const citesNormalises = new Set(cites.map((c) => path.normalize(c.replace(/\/$/, ''))));
  for (const sousDossier of DOSSIERS_A_CITER) {
    for (const fichier of listerFichiers(path.join(racine, sousDossier))) {
      const relatif = path.relative(racine, fichier);
      if (!citesNormalises.has(path.normalize(relatif))) {
        avert('fichiers', `« ${relatif.split(path.sep).join('/')} » n'est cité nulle part dans SKILL.md`);
      }
    }
  }

  // --- tests/cas-de-test.json ---------------------------------------------------
  const cheminTests = path.join(racine, 'tests', 'cas-de-test.json');
  if (!existsSync(cheminTests)) {
    erreur('tests', 'fichier tests/cas-de-test.json absent');
  } else {
    let donnees;
    try {
      donnees = JSON.parse(readFileSync(cheminTests, 'utf8'));
    } catch (e) {
      erreur('tests', `tests/cas-de-test.json : JSON invalide (${e.message})`);
    }
    if (donnees !== undefined) verifierCasDeTest(donnees, nom, erreur, avert);
  }

  // --- typographie : tiret cadratin interdit dans tous les fichiers du skill ---
  for (const fichier of listerFichiers(racine)) {
    const contenu = readFileSync(fichier);
    if (contenu.includes(0)) continue; // fichier binaire
    const relatif = path.relative(racine, fichier).split(path.sep).join('/');
    const lignes = contenu.toString('utf8').split(/\r?\n/);
    const fautives = [];
    lignes.forEach((l, k) => { if (l.includes(TIRET_CADRATIN)) fautives.push(k + 1); });
    if (fautives.length) {
      const affichees = fautives.slice(0, MAX_LIGNES_SIGNALEES).join(', ');
      const suite = fautives.length > MAX_LIGNES_SIGNALEES ? ` (+ ${fautives.length - MAX_LIGNES_SIGNALEES} autres)` : '';
      erreur('typographie', `tiret cadratin (U+2014) dans ${relatif}, ligne(s) ${affichees}${suite} : `
        + 'utiliser « : », « , », des parenthèses ou un tiret simple');
    }
  }

  return constats;
}

function verifierCasDeTest(donnees, nom, erreur, avert) {
  if (typeof donnees !== 'object' || donnees === null || Array.isArray(donnees)) {
    erreur('tests', 'la racine doit être un objet { "skill": …, "cas": [ … ] }');
    return;
  }
  if (donnees.skill !== nom) erreur('tests', `« skill » vaut « ${donnees.skill} » au lieu de « ${nom} »`);
  if (!Array.isArray(donnees.cas) || donnees.cas.length === 0) {
    erreur('tests', '« cas » doit être un tableau non vide');
    return;
  }
  const ids = new Set();
  const compte = { positif: 0, negatif: 0 };
  donnees.cas.forEach((c, index) => {
    const ref = `cas[${index}]`;
    if (typeof c !== 'object' || c === null) { erreur('tests', `${ref} doit être un objet`); return; }
    if (typeof c.id !== 'string' || c.id.trim() === '') erreur('tests', `${ref} : « id » absent`);
    else if (ids.has(c.id)) erreur('tests', `${ref} : « id » dupliqué « ${c.id} »`);
    else ids.add(c.id);
    if (c.type !== 'positif' && c.type !== 'negatif') erreur('tests', `${ref} : « type » doit valoir "positif" ou "negatif"`);
    else compte[c.type]++;
    for (const champ of ['requete', 'attendu']) {
      if (typeof c[champ] !== 'string' || c[champ].trim() === '') erreur('tests', `${ref} : « ${champ} » absent ou vide`);
    }
  });
  for (const type of ['positif', 'negatif']) {
    if (compte[type] < MIN_CAS_PAR_TYPE) {
      avert('tests', `${compte[type]} cas ${type}(s) : en prévoir au moins ${MIN_CAS_PAR_TYPE}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Ligne de commande
// ---------------------------------------------------------------------------

const AIDE = `Validateur de skills (norme agentskills.io, règles du plugin ai-toolbox)

Utilisation :
  node verifier_skill.mjs <dossier-skill>... [--strict] [--convention <fichier>]

Options :
  --strict              les avertissements deviennent bloquants (mode de la CI)
  --convention <f>      fichier de convention de nommage
                        (défaut : references/convention-nommage.json du skill qui contient ce script)
  --aide, -h            affiche cette aide

Contrôles :
  - SKILL.md présent, front matter YAML valide, clés standard uniquement
  - name : kebab-case, ≤ ${LONGUEUR_MAX_NOM} caractères, égal au dossier,
    format <prefixe><domaine>-<verbe>[-<objet>] avec domaine et verbe du vocabulaire
  - description : présente, ${LONGUEUR_MIN_DESCRIPTION} à ${LONGUEUR_MAX_DESCRIPTION} caractères, sans chevrons,
    avec situations de déclenchement (« À utiliser quand… »), sans termes vagues
  - corps non vide, ≤ ${LIGNES_MAX_CORPS} lignes recommandées, sans noms d'outils de plateforme
  - chemins relatifs à la racine du skill ; fichiers cités existants ;
    fichiers de references/ et modeles/ cités
  - tests/cas-de-test.json présent, valide, avec ≥ ${MIN_CAS_PAR_TYPE} cas positifs et ≥ ${MIN_CAS_PAR_TYPE} négatifs
  - aucun tiret cadratin (U+2014) dans les fichiers texte du skill (erreur bloquante)

Codes de sortie : 0 conforme, 1 non conforme, 2 mauvaise utilisation.`;

const CONVENTION_PAR_DEFAUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)), '..', 'references', 'convention-nommage.json',
);

function principal(argv) {
  const dossiers = [];
  let strict = false;
  let cheminConvention = CONVENTION_PAR_DEFAUT;
  for (let k = 0; k < argv.length; k++) {
    const a = argv[k];
    if (a === '--strict') strict = true;
    else if (a === '--aide' || a === '-h' || a === '--help') { console.log(AIDE); return 0; }
    else if (a === '--convention') {
      if (argv[k + 1] === undefined) { console.error('Option --convention : valeur manquante.'); return 2; }
      cheminConvention = path.resolve(argv[++k]);
    } else if (a.startsWith('--convention=')) cheminConvention = path.resolve(a.slice('--convention='.length));
    else if (a.startsWith('-')) { console.error(`Option inconnue : ${a}\n\n${AIDE}`); return 2; }
    else dossiers.push(a);
  }
  if (dossiers.length === 0) { console.error(`Aucun dossier de skill indiqué.\n\n${AIDE}`); return 2; }

  let convention;
  try {
    convention = chargerConvention(cheminConvention);
  } catch (e) {
    console.error(`✖ ${e.message}`);
    return 2;
  }

  const symboles = { erreur: '✖', avertissement: '⚠', info: 'ℹ' };
  let nonConformes = 0;
  for (const dossier of dossiers) {
    const constats = verifierSkill(dossier, convention);
    const nbErreurs = constats.filter((c) => c.niveau === 'erreur').length;
    const nbAvert = constats.filter((c) => c.niveau === 'avertissement').length;
    const echec = nbErreurs > 0 || (strict && nbAvert > 0);
    if (echec) nonConformes++;
    const libelle = path.relative(process.cwd(), path.resolve(dossier)) || '.';
    const etat = echec ? '✖ NON CONFORME' : '✔ conforme';
    console.log(`${etat} : ${libelle} (${nbErreurs} erreur(s), ${nbAvert} avertissement(s)${strict ? ', mode strict' : ''})`);
    for (const c of constats) console.log(`  ${symboles[c.niveau]} [${c.champ}] ${c.message}`);
  }
  if (dossiers.length > 1) {
    console.log(`\n${dossiers.length - nonConformes}/${dossiers.length} skill(s) conforme(s).`);
  }
  return nonConformes > 0 ? 1 : 0;
}

process.exitCode = principal(process.argv.slice(2));
