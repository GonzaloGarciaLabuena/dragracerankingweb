"use client";

import styles from "./page.module.css";
import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { seasonService } from "@/lib/services/seasonService";
import { episodeService } from "@/lib/services/episodeService";
import { pointTypeService } from "@/lib/services/pointTypeService";
import { queenService } from "@/lib/services/queenService";
import { ppeService } from "@/lib/services/ppeService";
import { profileService } from "@/lib/services/profileService";
import SeasonSelector from "@/components/SeasonSelector/SeasonSelector";
import RankingModeSelector from "@/components/RankingModeSelector/RankingModeSelector";
import RankingTable from "./RankingTable";
import RankingTableTournamentMerge from "./RankingTableTournamentMerge";
import MobileOptionsSelector from "@/components/MobileOptionsSelector/MobileOptionsSelector";
import useIsMobile from "@/hooks/useIsMobile";

const prepareNormalRanking = (queens, episodes, mapPPE) => {
  return {
    queens,
    episodes,
    pointsMap: mapPPE.pointsMap,
  };
};

const prepareTournamentRanking = (queens, episodes, mapPPE) => {
  const brackets = [
    ...new Set(
      episodes
        .map((episode) => episode.bracket)
        .filter((bracket) => bracket != null && bracket !== -1),
    ),
  ];

  const maps = {};

  // Brackets
  for (const bracket of brackets) {
    const bracketEpisodes = episodes.filter(
      (episode) => episode.bracket === bracket,
    );

    const episodeIds = new Set(bracketEpisodes.map((episode) => episode.id));

    maps[bracket] = {
      episodes: bracketEpisodes,
      queens: queens.filter((queen) => queen.bracket === bracket),
      pointsMap: new Map(
        [...mapPPE.pointsMap].filter(([key]) => {
          const episodeId = key.split("|")[1];
          return episodeIds.has(episodeId);
        }),
      ),
    };
  }

  // Merge
  const mergeQueens = queens.filter((queen) => queen.merge);

  if (mergeQueens.length > 0) {
    const mergeQueenIds = new Set(mergeQueens.map((queen) => queen.id));

    const previousBrackets = new Set(mergeQueens.map((queen) => queen.bracket));

    // Episodios de los brackets + Merge
    const mergeEpisodes = episodes.filter(
      (episode) =>
        episode.bracket === -1 || previousBrackets.has(episode.bracket),
    );

    const mergeEpisodeIds = new Set(mergeEpisodes.map((episode) => episode.id));

    // Puntuaciones anteriores + puntuaciones del Merge
    const mergePointsMap = new Map(
      [...mapPPE.pointsMap].filter(([key]) => {
        const [queenId, episodeId] = key.split("|");

        return mergeQueenIds.has(queenId) && mergeEpisodeIds.has(episodeId);
      }),
    );

    maps[-1] = {
      episodes: mergeEpisodes,
      queens: mergeQueens,
      pointsMap: mergePointsMap,
    };
  }

  return maps;
};

export default function RankingPage() {
  const tableRef = useRef(null);
  const optionsRef = useRef(null);

  // ============================================
  // ESTADOS
  // ============================================

  const [seasons, setSeasons] = useState([]);
  const [selectedSeason, setSelectedSeason] = useState(null);
  const [episodes, setEpisodes] = useState([]);

  const [pointTypesNormal, setPointTypesNormal] = useState([]);
  const [pointTypesFinal, setPointTypesFinal] = useState([]);
  const [pointTypesFinalDraga, setPointTypesFinalDraga] = useState([]);
  const [pointTypesLipsync, setPointTypesLipsync] = useState([]);
  const [pointTypesAll, setPointTypesAll] = useState([]);

  const [activeCell, setActiveCell] = useState(false);

  // Ranking normal
  const [pointsMap, setPointsMap] = useState(new Map());

  // Datos compartidos
  const [pointsMapLipsync, setPointsMapLipsync] = useState(new Map());
  const [queens, setQueens] = useState([]);

  // Tournament
  const [mapsByBracket, setMapsByBracket] = useState({});

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [initialDataLoaded, setInitialDataLoaded] = useState(false);
  const [error, setError] = useState(null);

  const [sortBy, setSortBy] = useState("score");
  const [openDropdown, setOpenDropdown] = useState(null);

  const isMobile = useIsMobile();

  // ============================================
  // FUNCIONES COMPARTIDAS - FETCH
  // ============================================

  const fetchSeasons = async () => {
    const map = await seasonService.getRankableSeasons();
    setSeasons(map);
  };

  const fetchEpisodes = async (season) => {
    const map = await episodeService.getEpisodes(season.id);
    setEpisodes(map);
    return map;
  };

  const fetchPointTypes = async () => {
    const typesNormal = await pointTypeService.getPointTypes("default");
    const typesFinal = await pointTypeService.getPointTypes("final");
    const typesFinalDraga = await pointTypeService.getPointTypes("finalDraga");
    const typesLipsync = await pointTypeService.getPointTypes("lipsync");

    const allPointTypes = [
      ...typesNormal,
      ...typesFinal,
      ...typesFinalDraga,
      ...typesLipsync,
    ];

    setPointTypesNormal(typesNormal);
    setPointTypesFinal(typesFinal);
    setPointTypesFinalDraga(typesFinalDraga);
    setPointTypesLipsync(typesLipsync);
    setPointTypesAll(allPointTypes);

    return allPointTypes;
  };

  const fetchQueens = async (season) => {
    const data = await queenService.listQueens(season, null);
    setQueens(data.data);
    return data.data;
  };

  const fetchPPE = async (season, pointTypes = pointTypesAll) => {
    const map = await ppeService.getRanking(season, pointTypes);

    setPointsMap(map.pointsMap);
    setPointsMapLipsync(map.lipsyncPointsMap);

    return {
      pointsMap: map.pointsMap,
      lipsyncPointsMap: map.lipsyncPointsMap,
    };
  };

  const getProfile = async () => {
    const profileData = await profileService.getProfileData();
    setProfile(profileData);
  };

  // ============================================
  // NORMAL - CARGA DEL RANKING
  // ============================================

  const loadNormalRanking = (queens, episodes, mapPPE) => {
    const data = prepareNormalRanking(queens, episodes, mapPPE);

    setQueens(data.queens);
    setPointsMap(data.pointsMap);

    // Limpiar datos de Tournament anteriores
    setMapsByBracket({});
  };

  // ============================================
  // TOURNAMENT - CARGA DEL RANKING
  // ============================================

  const loadTournamentRanking = (queens, episodes, mapPPE) => {
    const maps = prepareTournamentRanking(queens, episodes, mapPPE);

    setMapsByBracket(maps);
  };

  // ============================================
  // CAMBIO DE TEMPORADA
  // ============================================

  const handleSeasonChange = async (season) => {
    setLoading(true);
    setSelectedSeason(season);

    try {
      const [episodes, queens, mapPPE] = await Promise.all([
        fetchEpisodes(season),
        fetchQueens(season),
        fetchPPE(season),
      ]);

      if (season.esTournament) {
        loadTournamentRanking(queens, episodes, mapPPE);
      } else {
        loadNormalRanking(queens, episodes, mapPPE);
      }
    } catch (error) {
      console.error("Error loading queens:", error);
      setError("No se ha podido cargar el ranking de la temporada.");
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // NORMAL - GUARDAR RANKING
  // ============================================

  const saveNormalRanking = async () => {
    await ppeService.saveRanking(
      selectedSeason,
      queens,
      episodes,
      pointsMap,
      pointsMapLipsync,
    );
  };

  // ============================================
  // TOURNAMENT - GUARDAR RANKING
  // ============================================

  const saveTournamentRanking = async () => {
    const tournamentPointsMap = new Map();

    // Guardar primero los puntos de los brackets originales
    Object.entries(mapsByBracket)
      .filter(([bracket]) => bracket !== "-1")
      .forEach(([, bracketData]) => {
        bracketData.pointsMap.forEach((value, key) => {
          tournamentPointsMap.set(key, value);
        });
      });

    // El Merge tiene prioridad sobre los puntos heredados
    const mergeData = mapsByBracket[-1];

    if (mergeData) {
      mergeData.pointsMap.forEach((value, key) => {
        tournamentPointsMap.set(key, value);
      });
    }

    await ppeService.saveRanking(
      selectedSeason,
      queens,
      episodes,
      tournamentPointsMap,
      pointsMapLipsync,
    );
  };

  // ============================================
  // GUARDAR RANKING
  // ============================================

  const saveRanking = async () => {
    try {
      if (selectedSeason.esTournament) {
        await saveTournamentRanking();
      } else {
        await saveNormalRanking();
      }

      alert("Ranking guardado correctamente");
    } catch (error) {
      const details = Array.isArray(error.cause) ? error.cause.join("\n") : "";

      alert(details ? `${error.message}\n\n${details}` : error.message);
    }
  };

  // ============================================
  // NORMAL - RENDERIZADO
  // ============================================

  const renderNormalRanking = () => (
    <RankingTable
      user={profile}
      season={selectedSeason}
      queens={queens}
      episodes={episodes}
      pointTypesNormal={pointTypesNormal}
      pointTypesFinal={pointTypesFinal}
      pointTypesFinalDraga={pointTypesFinalDraga}
      pointTypesLipsync={pointTypesLipsync}
      pointsMap={pointsMap}
      pointsMapLipsync={pointsMapLipsync}
      setPointsMap={setPointsMap}
      setPointsMapLipsync={setPointsMapLipsync}
      activeCell={activeCell}
      setActiveCell={setActiveCell}
      tableRef={tableRef}
      sortBy={sortBy}
    />
  );

  // ============================================
  // TOURNAMENT - ACTUALIZAR PUNTUACIONES
  // ============================================

  const setBracketPointsMap = (bracket, newPointsMap) => {
    setMapsByBracket((prev) => ({
      ...prev,
      [bracket]: {
        ...prev[bracket],
        pointsMap:
          typeof newPointsMap === "function"
            ? newPointsMap(prev[bracket].pointsMap)
            : newPointsMap,
      },
    }));
  };

  // ============================================
  // TOURNAMENT - RENDERIZADO
  // ============================================

  const renderTournamentRanking = () => {
    const sortedBrackets = Object.entries(mapsByBracket).sort(([a], [b]) => {
      if (a === "-1") return 1;
      if (b === "-1") return -1;
      return Number(a) - Number(b);
    });

    const episodesMerge = episodes.filter((episode) => episode.bracket === -1);

    return sortedBrackets.map(([bracket, bracketData]) => (
      <div key={bracket}>
        <h2>{bracket === "-1" ? "Merge" : `Bracket ${bracket}`}</h2>
        {bracket === "-1" ? (
          <RankingTableTournamentMerge
            user={profile}
            season={selectedSeason}
            queens={bracketData.queens}
            episodes={episodesMerge}
            allEpisodes={episodes}
            pointTypesNormal={pointTypesNormal}
            pointTypesFinal={pointTypesFinal}
            pointTypesFinalDraga={pointTypesFinalDraga}
            pointTypesLipsync={pointTypesLipsync}
            pointsMap={bracketData.pointsMap}
            pointsMapLipsync={pointsMapLipsync}
            setPointsMap={(newPointsMap) =>
              setBracketPointsMap(bracket, newPointsMap)
            }
            setPointsMapLipsync={setPointsMapLipsync}
            activeCell={activeCell}
            setActiveCell={setActiveCell}
            tableRef={tableRef}
            sortBy={sortBy}
          />
        ) : (
          <RankingTable
            user={profile}
            season={selectedSeason}
            queens={bracketData.queens}
            episodes={bracketData.episodes}
            pointTypesNormal={pointTypesNormal}
            pointTypesFinal={pointTypesFinal}
            pointTypesFinalDraga={pointTypesFinalDraga}
            pointTypesLipsync={pointTypesLipsync}
            pointsMap={bracketData.pointsMap}
            pointsMapLipsync={pointsMapLipsync}
            setPointsMap={(newPointsMap) =>
              setBracketPointsMap(bracket, newPointsMap)
            }
            setPointsMapLipsync={setPointsMapLipsync}
            activeCell={activeCell}
            setActiveCell={setActiveCell}
            tableRef={tableRef}
            sortBy={sortBy}
          />
        )}
      </div>
    ));
  };

  // ============================================
  // FUNCIONES COMPARTIDAS - DESCARGA
  // ============================================

  const downloadRanking = async () => {
    if (!tableRef.current) return;

    const table = tableRef.current;

    try {
      const backgroundColor = getComputedStyle(document.documentElement)
        .getPropertyValue("--color-table-background")
        .trim();

      const dataUrl = await toPng(table, {
        pixelRatio: 2,
        backgroundColor,
        cacheBust: true,
        style: {
          boxShadow: "none",
        },
      });

      const link = document.createElement("a");

      const seasonName = selectedSeason?.name
        ?.replace(/^rupaul's /i, "")
        ?.replace(/\s+/g, "-");

      link.download = `${profile?.username}-${seasonName}-ranking.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("Error al descargar el ranking:", error);
    }
  };

  // ============================================
  // FUNCIONES COMPARTIDAS - DROPDOWN
  // ============================================

  const handleDropdown = (dropdown) => {
    setOpenDropdown((prev) => (prev === dropdown ? null : dropdown));
  };

  // ============================================
  // USE EFFECT - CARGA INICIAL
  // ============================================

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);

      try {
        await Promise.all([getProfile(), fetchSeasons(), fetchPointTypes()]);

        setInitialDataLoaded(true);
      } catch (error) {
        console.error("Error loading ranking:", error);
        setError("No se han podido cargar los datos del ranking.");
      } finally {
        setLoading(false);
      }
    };

    loadData();

    const handleClick = (event) => {
      if (!optionsRef.current?.contains(event.target)) {
        setOpenDropdown(null);
      }
    };

    document.addEventListener("click", handleClick);

    return () => {
      document.removeEventListener("click", handleClick);
    };
  }, []);

  // ============================================
  // USE EFFECT - TEMPORADA DESDE URL
  // ============================================

  useEffect(() => {
    const seasonId = new URLSearchParams(window.location.search).get(
      "seasonId",
    );

    if (!initialDataLoaded || !seasonId || seasons.length === 0) {
      return;
    }

    const season = seasons.find(
      (season) => String(season.id) === String(seasonId),
    );

    if (season) {
      handleSeasonChange(season);
    }
  }, [initialDataLoaded, seasons]);

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className={styles.pageContent}>
      {loading && (
        <div className={styles.loadingOverlay}>
          <div className={styles.loadingSpinner}></div>
          <span>Cargando...</span>
        </div>
      )}

      {error && (
        <div className="error-modal">
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={() => setError(null)}>Cerrar</button>
        </div>
      )}

      <div ref={optionsRef} className={styles.options}>
        <div className={styles.seasonOptions}>
          <SeasonSelector
            seasons={seasons}
            selectedSeason={selectedSeason}
            dropdownOpen={openDropdown === "season"}
            setDropdownOpen={() => handleDropdown("season")}
            setOpenDropdown={setOpenDropdown}
            handleSeasonChange={handleSeasonChange}
          >
            Temporada
          </SeasonSelector>
        </div>

        {isMobile === null ? null : isMobile ? (
          <div className={styles.mobileOptions}>
            <MobileOptionsSelector
              selectedMode={sortBy}
              handleModeChange={setSortBy}
              saveRanking={saveRanking}
              downloadRanking={downloadRanking}
              dropdownOpen={openDropdown === "mobileOptions"}
              setDropdownOpen={() => handleDropdown("mobileOptions")}
            />
          </div>
        ) : (
          <div className={styles.desktopOptions}>
            <RankingModeSelector
              selectedMode={sortBy}
              dropdownOpen={openDropdown === "mode"}
              setDropdownOpen={() => handleDropdown("mode")}
              setOpenDropdown={setOpenDropdown}
              handleModeChange={setSortBy}
            >
              Ordenar por
            </RankingModeSelector>

            <button
              type="button"
              className={styles.optionButton}
              onClick={saveRanking}
            >
              Guardar
            </button>

            <button
              type="button"
              className={styles.optionButton}
              onClick={downloadRanking}
            >
              Descargar
            </button>
          </div>
        )}
      </div>

      {selectedSeason &&
        (selectedSeason.esTournament
          ? renderTournamentRanking()
          : renderNormalRanking())}
    </div>
  );
}
