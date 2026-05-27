import uuid
import numpy as np
from database import get_db


class FaceMatcher:
    def __init__(self, threshold=0.5):
        self.threshold = threshold

    def find_match(self, embedding: np.ndarray) -> tuple:
        embedding = embedding / np.linalg.norm(embedding)
        conn = get_db()
        rows = conn.execute("SELECT kid_id, embedding FROM face_embeddings").fetchall()
        conn.close()

        best_similarity = 0.0
        best_kid_id = None

        kid_similarities = {}
        for row in rows:
            stored = np.frombuffer(row["embedding"], dtype=np.float32)
            norm = np.linalg.norm(stored)
            if norm == 0:
                continue
            stored = stored / norm
            sim = self.cosine_similarity(embedding, stored)
            kid_id = row["kid_id"]
            if kid_id not in kid_similarities or sim > kid_similarities[kid_id]:
                kid_similarities[kid_id] = sim

        for kid_id, sim in kid_similarities.items():
            if sim > best_similarity:
                best_similarity = sim
                best_kid_id = kid_id

        if best_similarity >= self.threshold:
            return best_kid_id, best_similarity
        return None, best_similarity

    @staticmethod
    def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
        norm_a = np.linalg.norm(a)
        norm_b = np.linalg.norm(b)
        if norm_a == 0 or norm_b == 0:
            return 0.0
        return float(np.dot(a, b) / (norm_a * norm_b))

    def add_embedding(self, kid_id: str, embedding: np.ndarray) -> None:
        conn = get_db()
        conn.execute(
            "INSERT INTO face_embeddings (id, kid_id, embedding) VALUES (?, ?, ?)",
            (str(uuid.uuid4()), kid_id, embedding.tobytes()),
        )
        conn.commit()
        conn.close()
