"use strict";

/* ---------- Données ---------- */

// Unité « linéaire » : une simple multiplication la ramène à l'unité de base.
function linearUnit(label, symbol, factor) {
  return {
    label,
    symbol,
    toBase: (value) => value * factor,
    fromBase: (base) => base / factor,
  };
}

// Unités de base : mètre (longueur), kilogramme (masse), kelvin (température).
const CATEGORIES = {
  length: {
    defaultFrom: "km",
    defaultTo: "m",
    units: {
      mm: linearUnit("Millimètre", "mm", 0.001),
      cm: linearUnit("Centimètre", "cm", 0.01),
      m: linearUnit("Mètre", "m", 1),
      km: linearUnit("Kilomètre", "km", 1000),
      inch: linearUnit("Pouce", "in", 0.0254),
      foot: linearUnit("Pied", "ft", 0.3048),
      mile: linearUnit("Mile", "mi", 1609.344),
    },
  },
  mass: {
    defaultFrom: "kg",
    defaultTo: "lb",
    units: {
      mg: linearUnit("Milligramme", "mg", 0.000001),
      g: linearUnit("Gramme", "g", 0.001),
      kg: linearUnit("Kilogramme", "kg", 1),
      tonne: linearUnit("Tonne", "t", 1000),
      oz: linearUnit("Once", "oz", 0.028349523125),
      lb: linearUnit("Livre", "lb", 0.45359237),
    },
  },
  temperature: {
    defaultFrom: "celsius",
    defaultTo: "fahrenheit",
    units: {
      celsius: {
        label: "Celsius",
        symbol: "°C",
        toBase: (value) => value + 273.15,
        fromBase: (base) => base - 273.15,
      },
      fahrenheit: {
        label: "Fahrenheit",
        symbol: "°F",
        toBase: (value) => (value - 32) * 5 / 9 + 273.15,
        fromBase: (base) => (base - 273.15) * 9 / 5 + 32,
      },
      kelvin: linearUnit("Kelvin", "K", 1),
    },
  },
};

// Signe facultatif, puis des chiffres avec au maximum un point décimal.
const NUMBER_PATTERN = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

// Marge pour les imprécisions de calcul des nombres à virgule.
const ROUNDING_TOLERANCE = 1e-9;

/* ---------- Éléments de la page ---------- */

const form = document.querySelector("#converter-form");
const valueInput = document.querySelector("#value");
const fromSelect = document.querySelector("#from-unit");
const toSelect = document.querySelector("#to-unit");
const swapButton = document.querySelector("#swap-button");
const resultOutput = document.querySelector("#result");
const hintText = document.querySelector("#hint");
const errorText = document.querySelector("#error-message");

// Évite d'afficher « champ vide » avant que l'utilisateur ait saisi quelque chose.
let hasTyped = false;

/* ---------- Fonctions ---------- */

function getCategoryName() {
  return form.elements.category.value;
}

// Remplit les deux listes avec les unités de la catégorie choisie.
function fillUnitLists() {
  const { units, defaultFrom, defaultTo } = CATEGORIES[getCategoryName()];

  [fromSelect, toSelect].forEach((select) => {
    const options = Object.entries(units).map(
      ([key, unit]) => new Option(`${unit.label} (${unit.symbol})`, key)
    );
    select.replaceChildren(...options);
  });

  fromSelect.value = defaultFrom;
  toSelect.value = defaultTo;
}

// Arrondit et formate un nombre à la française (virgule, espaces des milliers).
function formatNumber(number) {
  const size = Math.abs(number);
  const isExtreme = size !== 0 && (size < 1e-6 || size >= 1e12);

  return new Intl.NumberFormat("fr-FR", {
    notation: isExtreme ? "scientific" : "standard",
    maximumSignificantDigits: 7,
  }).format(number);
}

// Lit la saisie : renvoie { number } si elle est valide, sinon { error }.
function readValue() {
  // Accepte « 1 250,5 » : on retire les espaces et on remplace la virgule.
  const text = valueInput.value.replace(/\s/g, "").replace(",", ".");

  if (text === "") {
    return { error: "Veuillez saisir une valeur." };
  }
  if (!NUMBER_PATTERN.test(text)) {
    return { error: "Valeur non numérique. Exemple valide : 12,5" };
  }
  return { number: Number(text) };
}

function showError(message) {
  errorText.textContent = message;
  valueInput.setAttribute("aria-invalid", "true");
  resultOutput.textContent = "—";
}

function clearError() {
  errorText.textContent = "";
  valueInput.removeAttribute("aria-invalid");
}

// Affiche l'équivalence d'une unité (ou une explication pour les températures).
function updateHint(fromUnit, toUnit) {
  if (getCategoryName() === "temperature") {
    hintText.textContent = "Les échelles de température n’ont pas le même zéro.";
    return;
  }
  const oneUnit = toUnit.fromBase(fromUnit.toBase(1));
  hintText.textContent = `1 ${fromUnit.symbol} = ${formatNumber(oneUnit)} ${toUnit.symbol}`;
}

// Fonction principale : valide la saisie, convertit et affiche.
function convert() {
  const { units } = CATEGORIES[getCategoryName()];
  const fromUnit = units[fromSelect.value];
  const toUnit = units[toSelect.value];
  const isTemperature = getCategoryName() === "temperature";

  updateHint(fromUnit, toUnit);

  if (!hasTyped) {
    resultOutput.textContent = "—";
    return;
  }

  const { number, error } = readValue();
  if (error) {
    showError(error);
    return;
  }

  const baseValue = fromUnit.toBase(number);

  if (isTemperature && baseValue < -ROUNDING_TOLERANCE) {
    showError("Impossible : cette température est sous le zéro absolu.");
    return;
  }
  if (!isTemperature && number < 0) {
    showError("Une longueur ou une masse ne peut pas être négative.");
    return;
  }

  let result = toUnit.fromBase(baseValue);
  if (isTemperature) {
    // Supprime les résidus du type 0,00000000000001 (et le « -0 »).
    result = Number(result.toFixed(9)) + 0;
  }

  clearError();
  resultOutput.textContent = `${formatNumber(result)} ${toUnit.symbol}`;
}

function swapUnits() {
  [fromSelect.value, toSelect.value] = [toSelect.value, fromSelect.value];
  convert();
}

/* ---------- Événements ---------- */

valueInput.addEventListener("input", () => {
  hasTyped = true;
  convert();
});

fromSelect.addEventListener("change", convert);
toSelect.addEventListener("change", convert);
swapButton.addEventListener("click", swapUnits);

form.addEventListener("change", (event) => {
  if (event.target.name === "category") {
    fillUnitLists();
    convert();
  }
});

// La touche Entrée ne doit pas recharger la page.
form.addEventListener("submit", (event) => event.preventDefault());

/* ---------- Initialisation ---------- */
fillUnitLists();
convert();
