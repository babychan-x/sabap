package com.sabap.backend;

import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.servlet.support.SpringBootServletInitializer;

/**
 * VPS の Tomcat に WAR ファイルとして置いたときに、アプリを起動するための入口（12/17 追加）。
 * Tomcat は main メソッドを呼ばないので、代わりにこのクラスから BackendApplication を起動する。
 * 自分のパソコン（Eclipse で BackendApplication を実行）では使われない。
 */
public class ServletInitializer extends SpringBootServletInitializer {

	@Override
	protected SpringApplicationBuilder configure(SpringApplicationBuilder application) {
		return application.sources(BackendApplication.class);
	}

}
