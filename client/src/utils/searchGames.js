const ROMAN_NUMERALS = {
  i: "1",
  ii: "2",
  iii: "3",
  iv: "4",
  v: "5",
  vi: "6",
  vii: "7",
  viii: "8",
  ix: "9",
  x: "10",
};

const extractWords = (text) => {
  return String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
};

const isRomanSequel = (word, index, words) => {
  if (index === 0 || !ROMAN_NUMERALS[word]) return false;
  if (word === "i") return index === words.length - 1;
  return true;
};

const isSequelToken = (word, index, words) => {
  return (
    isRomanSequel(word, index, words) || (index > 0 && /^\d{1,2}$/.test(word))
  );
};

const convertRomanWords = (words) => {
  return words.map((word, index) =>
    isRomanSequel(word, index, words) ? ROMAN_NUMERALS[word] : word,
  );
};

const getAcronymInfo = (words) => {
  const parts = words.map((word, index) => {
    if (/^\d+$/.test(word)) return word;
    if (isRomanSequel(word, index, words)) return word;
    return word[0];
  });

  const prefixes = [];
  let running = "";

  for (const part of parts) {
    running += part;
    prefixes.push(running);
  }

  return { full: running, prefixes };
};

const matchesJoinedTokens = (words, startIndex, query) => {
  let running = "";

  for (let i = startIndex; i < words.length; i++) {
    const word = words[i];
    running += word;

    if (running === query) return true;

    if (running.length > query.length) {
      if (!running.startsWith(query)) return false;
      return !isSequelToken(word, i, words);
    }
  }

  return false;
};

const getEditDistance = (a, b) => {
  const lenA = a.length;
  const lenB = b.length;
  const grid = Array.from({ length: lenA + 1 }, () => Array(lenB + 1).fill(0));

  for (let i = 0; i <= lenA; i++) grid[i][0] = i;
  for (let j = 0; j <= lenB; j++) grid[0][j] = j;

  for (let i = 1; i <= lenA; i++) {
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;

      grid[i][j] = Math.min(
        grid[i - 1][j] + 1,
        grid[i][j - 1] + 1,
        grid[i - 1][j - 1] + cost,
      );

      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        grid[i][j] = Math.min(grid[i][j], grid[i - 2][j - 2] + 1);
      }
    }
  }

  return grid[lenA][lenB];
};

const scoreVariant = (titleWords, queryWords) => {
  const cleanTitle = titleWords.join(" ");
  const compactTitle = titleWords.join("");
  const acronym = getAcronymInfo(titleWords);

  const cleanQuery = queryWords.join(" ");
  const compactQuery = queryWords.join("");
  const lastQueryIndex = queryWords.length - 1;
  const endsWithSequel = isSequelToken(
    queryWords[lastQueryIndex],
    lastQueryIndex,
    queryWords,
  );

  if (cleanTitle === cleanQuery || compactTitle === compactQuery) return 100;
  if (
    (endsWithSequel
      ? cleanTitle.startsWith(`${cleanQuery} `)
      : cleanTitle.startsWith(cleanQuery)) ||
    matchesJoinedTokens(titleWords, 0, compactQuery)
  ) {
    return 90;
  }
  if (compactQuery === acronym.full) return 85;
  if (compactQuery.length >= 3 && acronym.prefixes.includes(compactQuery)) {
    return 80;
  }

  let totalScore = 0;

  for (let qIDX = 0; qIDX < queryWords.length; qIDX++) {
    const qWord = queryWords[qIDX];
    let bestWordScore = 0;

    if (titleWords.includes(qWord)) {
      bestWordScore = 70;
    } else if (
      titleWords.some(
        (tWord, tIdx) =>
          !isSequelToken(tWord, tIdx, titleWords) && tWord.startsWith(qWord),
      )
    ) {
      bestWordScore = 60;
    } else if (
      qWord === acronym.full ||
      (qWord.length >= 3 && acronym.prefixes.includes(qWord))
    ) {
      bestWordScore = 55;
    } else if (
      qWord.length >= 4 &&
      titleWords.some(
        (_, tIdx) =>
          tIdx < titleWords.length - 1 &&
          matchesJoinedTokens(titleWords, tIdx, qWord),
      )
    ) {
      bestWordScore = 50;
    } else if (
      qWord.length >= 4 &&
      titleWords.some((tWord) => tWord.includes(qWord))
    ) {
      bestWordScore = 40;
    } else if (
      qWord.length >= 4 &&
      !/^\d+$/.test(qWord) &&
      !isSequelToken(qWord, qIDX, queryWords)
    ) {
      const maxTypos = qWord.length >= 7 ? 2 : 1;

      const hasCloseTypo = titleWords.some((tWord, tIdX) => {
        if (/^\d+$/.test(tWord) || isSequelToken(tWord, tIdX, titleWords)) {
          return false;
        }
        if (Math.abs(tWord.length - qWord.length) > maxTypos) return false;
        return getEditDistance(qWord, tWord) <= maxTypos;
      });

      if (hasCloseTypo) bestWordScore = 30;
    }

    if (bestWordScore === 0) return 0;
    totalScore += bestWordScore;
  }

  return totalScore / queryWords.length;
};

const getGameScore = (game, rawQueryWords, romanQueryWords) => {
  if (!game?.title) return 0;

  const rawTitleWords = extractWords(game.title);
  if (rawTitleWords.length === 0) return 0;

  const romanTitleWords = convertRomanWords(rawTitleWords);

  return Math.max(
    scoreVariant(rawTitleWords, rawQueryWords),
    scoreVariant(romanTitleWords, romanQueryWords),
  );
};

export const searchGames = (games, searchQuery) => {
  if (!Array.isArray(games)) return [];
  if (!searchQuery || !searchQuery.trim()) return games;

  const rawQueryWords = extractWords(searchQuery);
  if (rawQueryWords.length === 0) return [];

  const romanQueryWords = convertRomanWords(rawQueryWords);

  return games
    .map((game) => ({
      game,
      score: getGameScore(game, rawQueryWords, romanQueryWords),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.game);
};
