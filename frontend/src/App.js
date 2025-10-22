import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const migrate = (arr) =>
    (arr || []).map((x) => {
      if (x.url && (!x.urlMobile && !x.urlKlein)) {
        return { name: x.name, img: x.img, urlMobile: x.url, urlKlein: "" };
      }
      return x;
    });

  const [searches, setSearches] = useState(() => {
    const saved = localStorage.getItem("searches");
    return migrate(saved ? JSON.parse(saved) : []);
  });

  const [statuses, setStatuses] = useState({});
  const [lastCheck, setLastCheck] = useState(null);
  const prevStatuses = useRef({});

  const [newName, setNewName] = useState("");
  const [newImg, setNewImg] = useState("");
  const [newUrlMobile, setNewUrlMobile] = useState("");
  const [newUrlKlein, setNewUrlKlein] = useState("");

  const [editing, setEditing] = useState(null);
  const [editImg, setEditImg] = useState("");
  const [editUrlMobile, setEditUrlMobile] = useState("");
  const [editUrlKlein, setEditUrlKlein] = useState("");

  const [sortOrder, setSortOrder] = useState(
    () => localStorage.getItem("sortOrder") || "default"
  );

  const playSound = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.value = 0.15;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {}
  };

  const callBackend = async (source, url) => {
    const res = await axios.get("http://127.0.0.1:8000/check", {
      params: { source, url },
    });
    return res.data;
  };

  const checkLinks = async () => {
    for (const item of searches) {
      for (const [source, link] of [
        ["mobile", item.urlMobile],
        ["klein", item.urlKlein],
      ]) {
        if (!link) continue;
        try {
          const data = await callBackend(source, link);
          const prevAll = prevStatuses.current[item.name] || {};
          const prev = prevAll[source] || {};
          const newCount =
            data.new_count ?? (data.new_ids ? data.new_ids.length : 0);
          let newState;
          if (data.status === "ok") {
            if (newCount > 0) {
              newState = {
                state: "ok",
                hasNew: true,
                count: (prev.count || 0) + newCount,
              };
              if (!prev.hasNew) playSound();
            } else {
              newState = prev.hasNew
                ? prev
                : { state: "no-results", hasNew: false, count: 0 };
            }
          } else {
            newState = { state: "error", hasNew: false, count: 0 };
          }

          setStatuses((old) => ({
            ...old,
            [item.name]: { ...(old[item.name] || {}), [source]: newState },
          }));

          prevStatuses.current[item.name] = {
            ...(prevStatuses.current[item.name] || {}),
            [source]: newState,
          };
        } catch {
          const errorState = { state: "error", hasNew: false, count: 0 };
          setStatuses((old) => ({
            ...old,
            [item.name]: { ...(old[item.name] || {}), [source]: errorState },
          }));
          prevStatuses.current[item.name] = {
            ...(prevStatuses.current[item.name] || {}),
            [source]: errorState,
          };
        }
      }
    }
    setLastCheck(new Date());
  };

  useEffect(() => {
    localStorage.setItem("searches", JSON.stringify(searches));
  }, [searches]);

  useEffect(() => {
    checkLinks();
    const interval = setInterval(checkLinks, 60000);
    return () => clearInterval(interval);
  }, [searches]);

  const openHalf = (item, source) => {
    const url = source === "mobile" ? item.urlMobile : item.urlKlein;
    if (!url) return;

    const updated = { ...(statuses[item.name] || {}) };
    updated[source] = {
      ...(updated[source] || {}),
      hasNew: false,
      count: 0,
      state: "seen",
    };

    setStatuses((old) => ({ ...old, [item.name]: updated }));
    prevStatuses.current[item.name] = updated;

    window.open(url, "_blank");
  };

  const handleAddSearch = () => {
    if (
      !newName.trim() ||
      !newImg.trim() ||
      (!newUrlMobile.trim() && !newUrlKlein.trim())
    ) {
      alert("Uzupełnij nazwę, obrazek i przynajmniej jeden link.");
      return;
    }
    const entry = {
      name: newName.trim(),
      img: newImg.trim(),
      urlMobile: newUrlMobile.trim(),
      urlKlein: newUrlKlein.trim(),
    };
    const updated = [...searches, entry];
    setSearches(updated);
    localStorage.setItem("searches", JSON.stringify(updated));
    setNewName("");
    setNewImg("");
    setNewUrlMobile("");
    setNewUrlKlein("");
  };

  const handleRemove = (name) => {
    if (!window.confirm(`Usunąć "${name}"?`)) return;
    const updated = searches.filter((x) => x.name !== name);
    setSearches(updated);
    localStorage.setItem("searches", JSON.stringify(updated));
    const ns = { ...statuses };
    delete ns[name];
    setStatuses(ns);
    delete prevStatuses.current[name];
  };

  const startEdit = (item) => {
    setEditing(item.name);
    setEditImg(item.img);
    setEditUrlMobile(item.urlMobile || "");
    setEditUrlKlein(item.urlKlein || "");
  };

  const saveEdit = () => {
    const updated = searches.map((s) =>
      s.name === editing
        ? {
            ...s,
            img: editImg,
            urlMobile: editUrlMobile,
            urlKlein: editUrlKlein,
          }
        : s
    );
    setSearches(updated);
    localStorage.setItem("searches", JSON.stringify(updated));
    setEditing(null);
  };

  const cancelEdit = () => setEditing(null);

  const getFilter = (stateObj) => {
    if (!stateObj) return "grayscale(100%)";
    if (stateObj.state === "ok" && stateObj.hasNew) return "none";
    if (stateObj.state === "seen") return "brightness(0.5)";
    if (stateObj.state === "error") return "grayscale(50%) brightness(0.4)";
    return "grayscale(100%)";
  };

  const sortedSearches = [...searches].sort((a, b) => {
    if (sortOrder === "asc") return a.name.localeCompare(b.name);
    if (sortOrder === "desc") return b.name.localeCompare(a.name);
    return 0;
  });

  const toggleSort = () => {
    const next =
      sortOrder === "default"
        ? "asc"
        : sortOrder === "asc"
        ? "desc"
        : "default";
    setSortOrder(next);
    localStorage.setItem("sortOrder", next);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center p-2 sm:p-4">
      <h1 className="text-xl sm:text-2xl font-bold mb-3">
        🚗 Monitor: Mobile.de + Kleinanzeigen
      </h1>

      {/* Formularz dodawania */}
      <div className="flex flex-col gap-2 mb-4 w-full max-w-5xl text-sm sm:text-base">
        <div className="flex flex-col md:flex-row gap-2">
          <input
            type="text"
            placeholder="🏷️ Nazwa"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="flex-1 p-2 rounded-lg text-black"
          />
          <input
            type="text"
            placeholder="🖼️ URL obrazka"
            value={newImg}
            onChange={(e) => setNewImg(e.target.value)}
            className="flex-1 p-2 rounded-lg text-black"
          />
        </div>
        <div className="flex flex-col md:flex-row gap-2">
          <input
            type="text"
            placeholder="🔗 Link Mobile.de"
            value={newUrlMobile}
            onChange={(e) => setNewUrlMobile(e.target.value)}
            className="flex-1 p-2 rounded-lg text-black"
          />
          <input
            type="text"
            placeholder="🔗 Link Kleinanzeigen"
            value={newUrlKlein}
            onChange={(e) => setNewUrlKlein(e.target.value)}
            className="flex-1 p-2 rounded-lg text-black"
          />
          <button
            onClick={handleAddSearch}
            className="bg-green-600 hover:bg-green-700 px-3 py-2 rounded-lg font-semibold"
          >
            ➕ Dodaj
          </button>
        </div>
      </div>

      {/* Sortowanie */}
      <div className="mb-2">
        <button
          onClick={toggleSort}
          className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded-lg font-semibold text-sm"
        >
          Sortuj:{" "}
          {sortOrder === "asc"
            ? "A–Z"
            : sortOrder === "desc"
            ? "Z–A"
            : "🔀"}
        </button>
      </div>

      <p className="text-xs text-gray-400 mb-2">
        ⏰ Ostatnie sprawdzenie:{" "}
        {lastCheck ? lastCheck.toLocaleTimeString("pl-PL") : "—"}
      </p>

      {/* Kafelki */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 w-full max-w-7xl">
        {sortedSearches.map((item) => {
          const sAll = statuses[item.name] || {};
          const sMobile = sAll.mobile;
          const sKlein = sAll.klein;
          const isEditing = editing === item.name;

          return (
            <div
              key={item.name}
              className="relative rounded-lg overflow-hidden shadow-md bg-gray-800 group"
              style={{ height: "140px" }}
            >
              {!isEditing ? (
                <>
                  {/* Jedno zdjęcie tła */}
                  <div
                    className="relative"
                    style={{
                      height: "100%",
                      cursor: "pointer",
                    }}
                  >
                    <img
                      src={item.img}
                      alt={item.name}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        filter:
                          getFilter(sMobile) === "none" ||
                          getFilter(sKlein) === "none"
                            ? "none"
                            : "grayscale(100%)",
                        transition: "filter 0.4s ease",
                      }}
                    />

                    {/* Górna strefa - Mobile.de */}
                    <div
                      onClick={() => openHalf(item, "mobile")}
                      className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-black/40 to-transparent hover:bg-black/30 transition"
                    >
                      <div className="badge-top-left">Mobile.de</div>
                      {sMobile?.count > 0 && (
                        <div className="badge-new">🆕 {sMobile.count}</div>
                      )}
                    </div>

                    {/* Dolna strefa - Kleinanzeigen */}
                    <div
                      onClick={() => openHalf(item, "klein")}
                      className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/40 to-transparent hover:bg-black/30 transition"
                    >
                      <div className="badge-bottom-left">Kleinanzeigen</div>
                      {sKlein?.count > 0 && (
                        <div className="badge-new-bottom">
                          🆕 {sKlein.count}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Pasek tytułu */}
                  <div className="absolute bottom-0 left-0 right-0 text-center py-0.5 text-[10px] bg-black bg-opacity-40">
                    <h2 className="font-semibold truncate">{item.name}</h2>
                  </div>

                  {/* Przyciski edycji */}
                  <div className="absolute top-0.5 right-0.5 flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={() => startEdit(item)}
                      className="bg-yellow-500 hover:bg-yellow-600 text-black rounded-full px-1 text-[10px]"
                    >
                      ✏
                    </button>
                    <button
                      onClick={() => handleRemove(item.name)}
                      className="bg-red-600 hover:bg-red-700 text-white rounded-full px-1 text-[10px]"
                    >
                      ✖
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-2 text-xs bg-gray-700 h-full flex flex-col justify-between">
                  <input
                    type="text"
                    value={editImg}
                    onChange={(e) => setEditImg(e.target.value)}
                    className="text-black text-[10px] p-1 rounded mb-1"
                    placeholder="URL obrazka"
                  />
                  <input
                    type="text"
                    value={editUrlMobile}
                    onChange={(e) => setEditUrlMobile(e.target.value)}
                    className="text-black text-[10px] p-1 rounded mb-1"
                    placeholder="Link Mobile.de"
                  />
                  <input
                    type="text"
                    value={editUrlKlein}
                    onChange={(e) => setEditUrlKlein(e.target.value)}
                    className="text-black text-[10px] p-1 rounded mb-1"
                    placeholder="Link Kleinanzeigen"
                  />
                  <div className="flex justify-between mt-1">
                    <button
                      onClick={saveEdit}
                      className="bg-green-600 hover:bg-green-700 px-2 py-0.5 rounded text-[10px]"
                    >
                      💾
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="bg-gray-500 hover:bg-gray-600 px-2 py-0.5 rounded text-[10px]"
                    >
                      ❌
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default App;
