// src/components/shop/ShopWindow.tsx
// La tienda: una máquina de vending con las piezas que se compran con monedas, de más barata a más cara.
// Tu personaje se prueba la que tocas. La compra la decide el servidor (ShopController) y vending.ts la anima.

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaArrowLeft } from "react-icons/fa";
import api from "../../api/axios";
import { lockScroll } from "../../hooks/ui/scrollLock";
import { useDialogFocus } from "../../hooks/ui/useDialogFocus";
import { t } from "../../i18n";
import { formatNumber } from "../../i18n/format";
import { announceAchievements } from "../../store/ui/useAchievementNotificationStore";
import { Character } from "../character/Character";
import { Coin } from "../character/Coin";
import { Photo } from "../character/Photo";
import { FOR_SALE, labelOf, previewLook, toLook, type CharacterLook, type Piece, type ShopItem } from "../character/pieces";
import { deliver, pickDelivery } from "./vending";
import styles from "./ShopWindow.module.css";

/** Coincide con la animación de salida del CSS */
const EXIT_MS = 260;
const SPEND_MS = 400;
const BULBS = 12;

const idOf = ({ piece, value }: { piece: Piece; value: string }) => `${piece}.${value}`;

/** Una balda por precio */
const SHELVES = [...new Set(FOR_SALE.map((item) => item.price))].sort((a, b) => a - b).map((price) => FOR_SALE.filter((item) => item.price === price));

interface ShopWindowProps {
	look: CharacterLook | null | undefined;
	start?: { piece: Piece; value: string };
	onWear: (piece: Piece, value: string) => void | Promise<void>;
	onUnlock?: (unlocked: string[]) => void;
	onClose: () => void;
}

export default function ShopWindow({ look: worn, start, onWear, onUnlock, onClose }: ShopWindowProps) {
	const look = useMemo(() => toLook(worn), [worn]);
	const [selected, setSelected] = useState<ShopItem>(() => FOR_SALE.find((item) => start && idOf(item) === idOf(start)) ?? SHELVES[0][0]);
	/** Con null aún no se sabe lo que tiene */
	const [wallet, setWallet] = useState<{ coins: number; unlocked: string[] } | null>(null);
	const [shownCoins, setShownCoins] = useState(0);
	const [message, setMessage] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);
	const [isHappy, setIsHappy] = useState(false);
	const [isClosing, setIsClosing] = useState(false);
	const boxRef = useRef<HTMLDivElement>(null);
	const floorRef = useRef<HTMLDivElement>(null);
	const stopRef = useRef<(() => void) | null>(null);
	const isMounted = useRef(true);

	const load = async () => {
		try {
			const { data } = await api.get("/me/pieces", { hideLoader: true } as any);
			if (!isMounted.current) return;
			// Con la sesión caducada la petición no falla, pero vuelve vacía
			if (!Array.isArray(data?.unlocked)) throw new Error("Sin respuesta");
			setWallet({ coins: data.coins ?? 0, unlocked: data.unlocked });
			setShownCoins(data.coins ?? 0);
		} catch {
			if (isMounted.current) setMessage(t("character:shop.noDisponible"));
		}
	};

	useDialogFocus(boxRef);
	useEffect(() => {
		isMounted.current = true;
		void load();
		const unlock = lockScroll();
		const handleKeyDown = (e: KeyboardEvent) => e.key === "Escape" && setIsClosing(true);
		window.addEventListener("keydown", handleKeyDown);
		return () => {
			isMounted.current = false;
			window.removeEventListener("keydown", handleKeyDown);
			unlock();
			stopRef.current?.();
		};
	}, []);

	const closeRef = useRef(onClose);
	closeRef.current = onClose;
	useEffect(() => {
		if (!isClosing) return;
		const timer = setTimeout(() => closeRef.current(), EXIT_MS);
		return () => clearTimeout(timer);
	}, [isClosing]);

	/** El saldo de la pantalla baja mientras entra la moneda */
	const spend = (from: number, to: number) => {
		const startedAt = performance.now();
		const step = () => {
			if (!isMounted.current) return;
			const done = Math.min(1, (performance.now() - startedAt) / SPEND_MS);
			setShownCoins(Math.round(from + (to - from) * (1 - (1 - done) ** 3)));
			if (done < 1) requestAnimationFrame(step);
		};
		step();
	};

	const id = idOf(selected), { piece, value, price } = selected;
	const isOwned = !!wallet?.unlocked.includes(id);
	const isWorn = look[piece] === value;
	const missing = wallet ? price - wallet.coins : 0;
	const canPress = !!wallet && !isBusy && (isOwned ? !isWorn : missing <= 0);

	const choose = (item: ShopItem) => {
		if (isBusy) return;
		setSelected(item);
		setIsHappy(false);
		if (wallet) setMessage(null);
	};

	const buy = async () => {
		const floor = floorRef.current;
		if (!wallet || !floor) return;
		setIsBusy(true);
		setIsHappy(false);
		setMessage(t("character:shop.sirviendo"));

		let bought: { coins: number; unlocked: string[]; newAchievements?: string[] };
		try {
			bought = (await api.post("/me/purchases", { piece, value }, { hideLoader: true } as any)).data;
			if (!Array.isArray(bought?.unlocked)) throw new Error("Sin respuesta");
		} catch (err: any) {
			if (!isMounted.current) return;
			const data = err.response?.data;
			setMessage(data?.error || data?.message || t("character:shop.noSeHaPodidoComprar"));
			setIsBusy(false);
			// Puede haberse comprado en otra pestaña
			void load();
			return;
		}

		onUnlock?.(bought.unlocked);
		const settle = () => {
			stopRef.current = null;
			announceAchievements(bought.newAchievements);
			if (!isMounted.current) return;
			setWallet({ coins: bought.coins, unlocked: bought.unlocked });
			setShownCoins(bought.coins);
			setMessage(null);
			setIsBusy(false);
		};
		if (!isMounted.current) return settle();

		// En una pantalla pequeña el cajón puede quedar fuera de la vista
		floor.querySelector("[data-tray]")?.scrollIntoView({ block: "nearest" });
		spend(wallet.coins, wallet.coins - price);
		const isLast = FOR_SALE.every((item) => bought.unlocked.includes(idOf(item)));
		stopRef.current = deliver(floor, id, pickDelivery(price, isLast), {
			onJam: () => setMessage(t("character:shop.atascada")),
			onLand: () => setMessage(t("character:shop.recoge")),
			onHop: () => setIsHappy(true),
			onEnd: settle,
		});
	};

	const wear = async () => {
		setIsBusy(true);
		try {
			await onWear(piece, value);
		} finally {
			if (isMounted.current) setIsBusy(false);
		}
	};

	const text = message
		?? (!wallet ? "" : isOwned ? t(isWorn ? "character:shop.laLlevasPuesta" : "character:shop.yaLaTienes")
			: missing > 0 ? t("character:shop.teFaltan", { missing: formatNumber(missing) }) : t("character:shop.cuesta", { price: formatNumber(price) }));
	const action = isOwned ? t(isWorn ? "character:shop.enUso" : "character:shop.usar")
		: missing > 0 ? t("character:shop.noTeLlega") : t("character:shop.comprar", { price: formatNumber(price) });
	const tried = { ...look, [piece]: value };
	const mood = isHappy ? "codicioso" : undefined;

	return createPortal(
		<div className={`${styles.overlay} ${isClosing ? styles.closing : ""}`} data-archivo onMouseDown={(e) => e.target === e.currentTarget && setIsClosing(true)}>
			<div ref={boxRef} className={styles.box} role="dialog" aria-modal="true" aria-labelledby="shop-title" tabIndex={-1}>
				<header className={styles.top}>
					<button type="button" onClick={() => setIsClosing(true)}>
						<FaArrowLeft aria-hidden="true" /> {t("character:shop.volver")}
					</button>
				</header>

				<div className={styles.scroll}>
					<div ref={floorRef} className={styles.floor}>
						<div className={styles.machine} data-machine>
							<div className={styles.sign}>
								<h2 id="shop-title">{t("character:shop.tienda")}</h2>
								<span className={styles.bulbs} data-bulbs aria-hidden="true">
									{Array.from({ length: BULBS }, (_, i) => <i key={i} />)}
								</span>
							</div>

							<div className={styles.glass} data-glass role="group" aria-label={t("character:shop.catalogo")}>
								{SHELVES.map((shelf) => (
									<div key={shelf[0].price} className={styles.shelf}>
										{shelf.map((item) => {
											const name = labelOf(item.piece, item.value, look.gender), itemId = idOf(item);
											const has = wallet?.unlocked.includes(itemId);
											return (
												<button
													key={itemId}
													type="button"
													className={`${styles.item} ${has ? styles.owned : ""}`}
													data-item={itemId}
													aria-pressed={itemId === id}
													aria-label={has ? t("character:shop.yaEsTuya", { name }) : t("character:shop.monedas", { name, price: formatNumber(item.price) })}
													onClick={() => choose(item)}
												>
													<span className={styles.coil}><i data-coil /></span>
													<span className={styles.picture} data-picture>
														{item.piece === "backdrop"
															? <Photo look={{ ...look, backdrop: item.value as CharacterLook["backdrop"] }} frame="none" />
															: <Character look={previewLook(look, item.piece, item.value)} view={item.piece === "outfit" ? "outfit" : "face"} />}
													</span>
													<span className={styles.tag}>{has ? t("character:shop.tuya") : formatNumber(item.price)}</span>
												</button>
											);
										})}
									</div>
								))}
								<div className={styles.tray} data-tray aria-hidden="true">
									<div className={styles.flap} data-flap>{t("character:shop.empuje")}</div>
								</div>
							</div>

							<div className={styles.pad}>
								<div className={styles.screen}>
									<p role="status">
										<strong>{labelOf(piece, value, look.gender)}</strong> <span>{text}</span>
									</p>
									<p className={styles.wallet}>{wallet && t("character:shop.saldo", { coins: formatNumber(shownCoins) })}</p>
								</div>
								<div className={styles.slot} aria-hidden="true">
									<span data-coin><Coin /></span>
								</div>
								<button type="button" className={styles.buy} aria-disabled={!canPress} onClick={() => canPress && void (isOwned ? wear() : buy())}>
									{action}
								</button>
							</div>
						</div>

						<div className={`${styles.figure} ${piece === "backdrop" ? styles.photo : ""}`} data-figure>
							{piece === "backdrop" ? <Photo look={tried} mood={mood} frame="full" /> : <Character look={tried} mood={mood} view="full" />}
						</div>
					</div>
				</div>
			</div>
		</div>,
		document.body,
	);
}
