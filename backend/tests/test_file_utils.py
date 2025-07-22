import io
import os
import uuid
import pytest
from fastapi import UploadFile
from pathlib import Path

from backend.persistence.repository import save_and_get_url, UPLOAD_FOLDER

def test_save_and_get_url_creates_file_and_returns_path(tmp_path, monkeypatch):
    temp_folder = tmp_path / "uploads" / "clues"
    temp_folder.mkdir(parents=True)
    monkeypatch.setattr("backend.persistence.repository.UPLOAD_FOLDER", temp_folder)

    content = b"test content"
    upload = UploadFile(filename="sample.txt", file=io.BytesIO(content))

    url = save_and_get_url(upload)

    assert url.startswith("/uploads/clues/"), f"返回 URL 应以 /uploads/clues/ 开头，但得到了 {url}"

    filename = Path(url).name
    saved_file = temp_folder / filename
    assert saved_file.exists(), f"文件 {saved_file} 不存在"

    assert saved_file.read_bytes() == content

    url2 = save_and_get_url(UploadFile(filename="sample.txt", file=io.BytesIO(content)))
    assert url2 != url, "两次上传应生成不同的文件名"
