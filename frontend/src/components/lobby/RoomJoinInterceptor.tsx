import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useRoomStore } from "../../store/room/useRoomStore";

export default function RoomJoinInterceptor() {
	const { id } = useParams();
	const navigate = useNavigate();
	const { setRoomId, setIsJoining } = useRoomStore();

	useEffect(() => {
		if (id) {
			// Guardar el ID y forzar el estado de unión
			setRoomId(id);
			setIsJoining(true);
			useRoomStore.setState({ needsPassword: false });

			// Redirigir al lobby para que muestre la interfaz (modal invitado o panel)
			navigate("/rooms", { replace: true });
		} else {
			navigate("/room-not-found", { replace: true });
		}
	}, [id, setRoomId, setIsJoining, navigate]);

	return null;
}
